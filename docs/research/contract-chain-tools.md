# Инструменты контрактной цепочки: TypeSpec → OpenAPI → клиентский SDK

Research-тикет [#8 «Инструменты контрактной цепочки»](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/8) карты решений [#1](https://github.com/coffeeplanter/ai-for-developers-project-386/issues/1).

Контекст (стек зафиксирован курсом, не обсуждается): `server/` — Fastify 5 + TypeScript, `client/` — React 19 + Vite 8 + TypeScript, npm workspaces в корне, инструменты через mise (node 26), тесты — Vitest. Сама настройка цепочки — тикет реализации следующего шага курса; здесь только решение «чем генерировать и какими командами». Инструменты подбираем под контракт сервиса записи на звонок: **Владелец** публикует **типы встреч** и свободные **Слоты**, **Гость** без регистрации делает **Бронирование** (термины — [GLOSSARY.md](../../GLOSSARY.md)).

Дата исследования: 2026-12-06. Все версии — `latest` в npm на эту дату.

## Резюме

| Вопрос тикета | Решение |
| --- | --- |
| Компилятор TypeSpec → OpenAPI | `@typespec/compiler` + `@typespec/openapi3` (+ `@typespec/http`, `@typespec/openapi`, опционально `@typespec/rest`) как devDependencies корня; команда `tsp compile spec/main.tsp`; по умолчанию — OpenAPI 3.0.0 в `spec/tsp-output/@typespec/openapi3/openapi.yaml` |
| Генератор TS-клиента из OpenAPI | `@hey-api/openapi-ts` (heyapi.dev): типы + fetch-SDK; против OpenAPI Generator — без Java, заточен под TypeScript, есть официальный Vite-плагин |
| Серверные артефакты для Fastify 5 | Поддерживаемого генератора нет: в OpenAPI Generator генератора для Fastify нет, плагин Fastify у heyapi помечен **Beta**, `fastify-openapi-glue` — community-пакет без TS-типов. Рекомендация: сервер пишем вручную по контракту, соответствие проверяем API-тестами (Vitest + fastify inject) |
| Хранение команд | В стиле репозитория: npm-скрипты в корневом `package.json` (`spec:openapi`, `spec:sdk`, umbrella-скрипт `spec`) + задача mise `spec`; вся цепочка — одной командой `mise run spec` |

## 1. Компилятор TypeSpec и команда генерации OpenAPI

### 1.1. Пакеты

За компиляцию `.tsp` в OpenAPI отвечает официальный набор npm-пакетов TypeSpec (проект Microsoft, [typespec.io](https://typespec.io/)):

- [`@typespec/compiler`](https://www.npmjs.com/package/@typespec/compiler) — «TypeSpec compiler and standard library», ставит CLI `tsp`; текущая версия 1.18.0; `engines: node >= 22.0.0` (в проекте node 26 через mise — совместимо).
- [`@typespec/openapi3`](https://www.npmjs.com/package/@typespec/openapi3) — «TypeSpec library for emitting OpenAPI 3.0 and OpenAPI 3.1 from the TypeSpec REST protocol binding»; именно этот пакет — эмиттер OpenAPI 3.x (bin `tsp-openapi3`); 1.18.0.
- [`@typespec/http`](https://www.npmjs.com/package/@typespec/http) — «TypeSpec HTTP protocol binding» (декораторы `@route`, `@get` и т. п.); 1.18.0; обязательный peer-dependency эмиттера `@typespec/openapi3`.
- [`@typespec/openapi`](https://www.npmjs.com/package/@typespec/openapi) — «TypeSpec library providing OpenAPI concepts», 1.18.0; тоже обязательный peer-dependency `@typespec/openapi3`. Уточнение к формулировке тикета: `@typespec/openapi` — это словарь OpenAPI-декораторов (`@oneOf`, `@useRef`), а эмиссию OpenAPI 3.x выполняет `@typespec/openapi3` ([README пакета](https://github.com/microsoft/typespec/blob/main/packages/openapi3/README.md)).
- [`@typespec/rest`](https://www.npmjs.com/package/@typespec/rest) — «TypeSpec REST protocol binding», 0.88.0; нужен для рест-паттернов ресурсов — на старте можно не ставить, доустановить при необходимости.

### 1.2. Установка в npm workspaces

Официальная [документация установки](https://typespec.io/docs/) предлагает глобальный CLI (`npm install -g @typespec/compiler`) или отдельный TypeSpec-проект через `tsp init` (шаблон `Generic REST API` со встроенными библиотеками `@typespec/http` и `@typespec/openapi3`). Для нашего монорепо отдельный `spec/package.json` не нужен: пакеты ставим как devDependencies **корня** — npm поднимет их в корневой `node_modules`, а `spec/` лежит внутри репозитория, поэтому пакеты достижимы и от точки входа `spec/main.tsp`, и от корня при запуске npm-скрипта. Точную схему зафиксирует тикет реализации; рекомендация — корень, тогда `mise run deps` (npm install) ставит все инструменты разом.

### 1.3. Команда компиляции и конфигурация

Источники — [README @typespec/openapi3](https://github.com/microsoft/typespec/blob/main/packages/openapi3/README.md) и [handbook по конфигурации](https://typespec.io/docs/handbook/configuration/configuration/):

```bash
tsp compile spec/main.tsp          # либо явно: --emit=@typespec/openapi3
```

Конфигурация — `spec/tspconfig.yaml`:

```yaml
kind: project          # spec/ — самостоятельный TypeSpec-проект (handbook: Project Configuration)
entrypoint: main.tsp    # значение по умолчанию
emit:
  - "@typespec/openapi3"
```

Ключевые факты из первоисточников:

- tspconfig.yaml ищется от каталога точки входа вверх по дереву («the closest tspconfig.yaml … in the same directory or closest parent directory from the TypeSpec entrypoint»), поэтому запуск `tsp compile spec/main.tsp` из корня найдёт `spec/tspconfig.yaml` ([Discovery](https://typespec.io/docs/handbook/configuration/configuration/#discovery)).
- Эмиттер по умолчанию выдаёт **OpenAPI 3.0.0**: опция `openapi-versions`, тип `"3.0.0" | "3.1.0" | "3.2.0"`, default `["3.0.0"]` ([README](https://github.com/microsoft/typespec/blob/main/packages/openapi3/README.md)).
- Вывод по умолчанию: `{output-dir}/{emitter-name}` → `spec/tsp-output/@typespec/openapi3/openapi.yaml` (структура проекта — в [документации](https://typespec.io/docs/)); опции `file-type: yaml|json`, `output-file` для переопределения.
- Режим наблюдения: `tsp compile . --watch` ([документация](https://typespec.io/docs/)).
- Прочие команды CLI: `tsp init`, `tsp install`, `tsp format`, `tsp info` ([handbook CLI](https://typespec.io/docs/handbook/cli/)).
- Минимальные требования окружения: Node.js 22.0.0 и npm 7.0.0 ([getting started](https://typespec.io/docs/getting-started/getting-started-rest/01-setup-basic-syntax/)) — у нас node 26.13.1, подходит; всем пакетам в npm указано `engines: node >= 22.0.0`.

### 1.4. Итог по §1

- Установка: `npm i -D -E @typespec/compiler @typespec/http @typespec/openapi @typespec/openapi3` (в корень; `@typespec/rest` — опционально).
- Файлы: `spec/main.tsp` + `spec/tspconfig.yaml` (`emit: ["@typespec/openapi3"]`).
- Команда: `tsp compile spec/main.tsp` → `spec/tsp-output/@typespec/openapi3/openapi.yaml` (OpenAPI 3.0.0 по умолчанию).

## 2. Генератор клиентского SDK из OpenAPI

### 2.1. Кандидаты курса

**[`@hey-api/openapi-ts`](https://www.npmjs.com/package/@hey-api/openapi-ts)** — «OpenAPI to TypeScript code generator. Production-grade SDKs, Zod schemas, TanStack Query hooks, and 20+ plugins. Used by Vercel, OpenCode, and PayPal». Версия 0.99.0; `engines: node >= 22.18.0`; peer `typescript >= 5.5.3 || >= 6.0.0` (клиент проекта на TypeScript 6.0.2 — совместимо). Официальные доки: [heyapi.dev](https://heyapi.dev/docs/openapi/typescript/get-started).

**[OpenAPI Generator](https://openapi-generator.tech/)** — генератор на Java с 100+ генераторами: клиенты на десятках языков, серверные заглушки, документация, схемы. npm-пакет [`@openapitools/openapi-generator-cli`](https://www.npmjs.com/package/@openapitools/openapi-generator-cli) (2.44.0) — обёртка, скачивающая `.jar`; для работы нужен Java runtime: «Java 11 runtime at minimum» для JAR, страница установки прямо предлагает Docker тем, кто «unable to install Java» ([installation](https://openapi-generator.tech/docs/installation)). TS-клиент генерируется одним из генераторов `typescript-fetch`, `typescript-axios`, `typescript-node` и т. д. ([список](https://openapi-generator.tech/docs/generators)).

### 2.2. Что выбираем для React 19 + Vite и почему

| Критерий | @hey-api/openapi-ts | OpenAPI Generator |
| --- | --- | --- |
| Рантайм генератора | чистый Node 22+ ([get started](https://heyapi.dev/docs/openapi/typescript/get-started): «runs in any Node.js 22+ environment») | Java 11+ (npm-обёртка качает JAR; [installation](https://openapi-generator.tech/docs/installation)) |
| Специализация | только TypeScript-артефакты: типы, SDK, валидаторы, хуки ([features](https://heyapi.dev/docs/openapi/typescript/get-started)) | универсальный: многоязычные клиенты, серверные заглушки, документация ([generators list](https://openapi-generator.tech/docs/generators)) |
| Что генерируется | по умолчанию TypeScript-интерфейсы + SDK поверх Fetch-клиента ([configuration](https://heyapi.dev/docs/openapi/typescript/configuration)) | один из typescript-генераторов (`typescript-fetch`, …) ([generators list](https://openapi-generator.tech/docs/generators)) |
| Vite | официальный `@hey-api/vite-plugin` для Vite 5–8 ([get started → Vite](https://heyapi.dev/docs/openapi/typescript/get-started)) | нет |
| Стабильность | «This package is in initial development. Please pin an exact version» ([get started](https://heyapi.dev/docs/openapi/typescript/get-started)) | зрелый проект |

Выбор: **`@hey-api/openapi-ts`**. Аргументы:

1. Тулчейн проекта — Node через mise; добавлять Java ради генерации одного TS-клиента не хотим (Java требуется всегда, даже через npm-обёртку — [installation](https://openapi-generator.tech/docs/installation)).
2. Генерирует ровно то, что нужно курсу: типы запросов/ответов и типизированный fetch-клиент — обычный TypeScript без адаптеров и специфики бандлера, в React 19 + Vite просто импортируется.
3. Первоклассная поддержка Vite (официальный плагин), активные релизы, документация с миграциями.
4. Отдельный пакет `@hey-api/client-fetch` больше не нужен: с openapi-ts 0.73.0 fetch-клиент «bundled directly inside @hey-api/openapi-ts» ([пакет помечен deprecated в npm](https://www.npmjs.com/package/@hey-api/client-fetch)).

OpenAPI Generator — разумный выбор для полиглотных команд и серверных заглушек на других фреймворках, но его сильные стороны в нашем стеке не нужны (а серверных заглушек для Fastify у него и нет — см. §3).

### 2.3. Конфигурация и команда

Источники — [configuration](https://heyapi.dev/docs/openapi/typescript/configuration) и [output](https://heyapi.dev/docs/openapi/typescript/output):

- Установка: `npm install @hey-api/openapi-ts -D -E` (пиновать точную версию).
- Конфиг `openapi-ts.config.ts` в корне репозитория («supports loading configuration from any file inside your project root folder»):

```ts
import { defineConfig } from '@hey-api/openapi-ts';

export default defineConfig({
  input: './spec/tsp-output/@typespec/openapi3/openapi.yaml',
  output: './client/src/api',
});
```

- По умолчанию генерируются TypeScript-интерфейсы и SDK; SDK по умолчанию работает поверх Fetch-клиента, плагин `@hey-api/client-fetch` указывать не обязательно ([output](https://heyapi.dev/docs/openapi/typescript/output): «If you choose to generate SDKs (enabled by default), we use the Fetch client»; [fetch client](https://heyapi.dev/docs/openapi/typescript/clients/fetch): «This step is optional because Fetch is the default client»).
- Структура вывода: `types.gen.ts` (типы), `sdk.gen.ts` (типизированные функции SDK), `client.gen.ts` (экземпляр клиента), `index.ts`, бандлы `client/` и `core/` ([output](https://heyapi.dev/docs/openapi/typescript/output)).
- Базовый URL настраивается на клиенте: `client.setConfig({ baseUrl: ... })` или через `runtimeConfigPath` ([fetch client](https://heyapi.dev/docs/openapi/typescript/clients/fetch)). В браузере достаточно относительного baseUrl: клиент и так ходит через Vite-прокси `/api` → :3000 (AGENTS.md).
- heyapi поддерживает «all valid OpenAPI versions» ([configuration → Input](https://heyapi.dev/docs/openapi/typescript/configuration)) — OpenAPI 3.0.0, которую по умолчанию выпускает TypeSpec, переваривается без дополнительных настроек.
- Запуск: `openapi-ts` (npm-скрипт; конфиг подхватится сам) или `npx @hey-api/openapi-ts -i <спека> -o <папка>` ([get started](https://heyapi.dev/docs/openapi/typescript/get-started)).
- Опция для dev-режима: [`@hey-api/vite-plugin`](https://www.npmjs.com/package/@hey-api/vite-plugin) (0.3.2; peers `vite ^5..^8`, `@hey-api/openapi-ts < 2` — совместимо с нашим Vite 8.3.8) встраивает пересборку SDK в пайплайн Vite ([get started → Vite](https://heyapi.dev/docs/openapi/typescript/get-started)). Для курса прозрачнее явная генерация командой — решать тикету реализации.

### 2.4. Итог по §2

- Пакет: `@hey-api/openapi-ts` — devDependency корня, точный пин (текущая 0.99.0).
- Конфиг: `openapi-ts.config.ts` в корне (input → `spec/tsp-output/@typespec/openapi3/openapi.yaml`, output → `client/src/api`).
- Команда: `openapi-ts` (npm-скрипт `spec:sdk`).
- Результат: TypeScript-типы + fetch-SDK для всех эндпоинтов (типы встреч, Слоты, Бронирования) — без Java и без клиентских зависимостей.

## 3. Серверные артефакты для Fastify 5

Вопрос тикета: есть ли поддерживаемый генератор серверных заглушек/типов/валидации для Fastify, или сервер пишется по контракту с проверкой тестами.

Проверено по первоисточникам:

1. **OpenAPI Generator**: в официальном [списке генераторов](https://openapi-generator.tech/docs/generators) серверных генераторов для Node.js два — `nodejs-express-server` (beta) и `typescript-nestjs-server` (beta). Генератора для Fastify **нет**.
2. **Плагин `fastify` у heyapi**: существует — «Generate Fastify v5 route handlers from OpenAPI»: типизированные обработчики `fastify.gen.ts` (интерфейс `RouteHandlers` и регистрация `fastify.register(glue, { serviceHandlers })`). Но страница плагина помечена **Beta**, на момент исследования у него один коллаборатор ([доки плагина](https://heyapi.dev/docs/openapi/typescript/plugins/fastify)). Закладываться на beta в учебном проекте не хотим.
3. **[`fastify-openapi-glue`](https://www.npmjs.com/package/fastify-openapi-glue)** — community-пакет Hans Klunder (seriousme), развивается с 2018 года, свежий релиз 4.13.0 (2026-11-27), тестируется против fastify ^5.12.8 (devDependencies), то есть Fastify 5 поддерживается. Он встраивает спеку в рантайме («All schema and routes will be taken from the OpenApi specification»), а его CLI-генератор проекта создаёт только JavaScript (`--type=javascript` / `standaloneJS`), типов для TypeScript не генерирует. Один мейнтейнер, пакет вне организации fastify; добавляет слой «магии» между контрактом и обработчиками.
4. Официальная экосистема TypeSpec серверных эмиттеров для Fastify также не содержит: документированные библиотеки `@typespec/*` — протокольные биндинги (http, rest) и эмиттеры артефактов вроде OpenAPI/JSON Schema ([индекс документации](https://typespec.io/docs/llms.txt)).

### 3.1. Рекомендация

Писать `server/` **вручную по контракту** — курс это явно допускает, качественного генератора мы не нашли, а ядро проекта (генерация Слотов, пересечение Бронирований, защита от гонки) — это и есть ручная серверная логика. Соответствие контракту проверяем контракт-тестами в существующем стеке тестирования:

- API-тесты в Vitest через `fastify.inject` (сервер уже на Fastify 5 — `server/package.json`; Vitest уже в обоих воркспейсах) прогоняют каждый маршрут: пути и методы — против сгенерированной OpenAPI; коды ответов — как в контракте (400 на невалидные данные Гостя, 409 при конфликте Бронирований, 200/201 на успех);
- при желании тела ответов дополнительно валидировать против `components.schemas` сгенерированной спеки любым JSON Schema-валидатором — отдельный инструмент не нужен;
- карта решений уже требует API-тесты как обязательный элемент будущих тикетов реализации (issue #1, Notes) — контракт-тесты естественно туда ложатся.

Запасной вариант: если на шаге реализации захочется типизированных обработчиков, вернуться к [плагину fastify у heyapi](https://heyapi.dev/docs/openapi/typescript/plugins/fastify), когда он выйдет из beta, — он лучше всего стыкуется с выбранной цепочкой.

## 4. Хранение команд: цепочка одним вызовом

Существующие конвенции репозитория (первоисточники — файлы репо):

- [`mise.toml`](../../mise.toml): задачи `deps` («Install npm dependencies» → `npm install`), `check` («Run all checks…» → `npm run check`), `format` (`npm run format`) и daemons для dev — mise-задачи — тонкие обёртки над npm-скриптами.
- [`package.json`](../../package.json): npm-скрипты уже образуют композицию — `check` = `format:check && lint && typecheck && test && knip`.
- [`AGENTS.md`](../../AGENTS.md): «Всё через mise»; `mise run check` — общий вызов проверок; контракт (TypeSpec → OpenAPI → SDK) «появится в spec/».

Рекомендация — тот же двухслойный паттерн (команды живут в npm, mise — единая точка входа):

```jsonc
// package.json (корень), scripts
"spec:openapi": "tsp compile spec/main.tsp",  // @typespec/compiler доступен через node_modules/.bin
"spec:sdk": "openapi-ts",                     // openapi-ts.config.ts в корне — подхватится сам
"spec": "npm run spec:openapi && npm run spec:sdk"
```

```toml
# mise.toml
[tasks.spec]
description = "Generate OpenAPI from TypeSpec and rebuild the client SDK"
run = "npm run spec"
```

Вся цепочка — одна команда: **`mise run spec`** — в стиле `mise run check` / `mise run format`. Она детерминированно повторяет `spec/main.tsp` → OpenAPI → `client/src/api` и годится для локального запуска, pre-push-хука и CI (детали подключения — на шаге реализации).

Открытые вопросы для тикета реализации (здесь не решаются):

- коммитить ли сгенерированные артефакты (`openapi.yaml`, `client/src/api`) или генерировать в CI;
- включать ли `mise run spec` в pre-push/CI-конвейер;
- достаточно ли OpenAPI 3.0.0 (дефолт TypeSpec; для нашего API без экзотики — да).

## Ограничения исследования

- Источники: официальные доки [typespec.io](https://typespec.io/docs/), [heyapi.dev](https://heyapi.dev/docs/openapi/typescript/get-started), [openapi-generator.tech](https://openapi-generator.tech/docs/generators), метаданные npm registry и README пакетов в GitHub — все были доступны из песочницы во время исследования; ограничений сети, влияющих на выводы, не было.
- Версии пакетов и статусы (beta-метка плагина Fastify у heyapi, активность `fastify-openapi-glue`) зафиксированы на 2026-12-06; перед реализацией стоит перепроверить.
- Поведение команд (`tsp compile spec/main.tsp`, discovery `tspconfig.yaml`, fetch-клиент по умолчанию у heyapi) взято из документации, а не из пробного запуска: установка пакетов и первая генерация — первый шаг тикета реализации.

## Источники

Первоисточники, по которым проверены утверждения:

1. npm registry: [@typespec/compiler](https://www.npmjs.com/package/@typespec/compiler) — 1.18.0, bin `tsp`, `engines: node >= 22.0.0`.
2. npm registry: [@typespec/openapi3](https://www.npmjs.com/package/@typespec/openapi3) — 1.18.0, описание эмиттера OpenAPI 3.0/3.1, peerDependencies `@typespec/http` и `@typespec/openapi`.
3. npm registry: [@typespec/http](https://www.npmjs.com/package/@typespec/http) («HTTP protocol binding»), [@typespec/rest](https://www.npmjs.com/package/@typespec/rest) («REST protocol binding», 0.88.0), [@typespec/openapi](https://www.npmjs.com/package/@typespec/openapi) («OpenAPI concepts»).
4. [microsoft/typespec — packages/openapi3/README.md](https://github.com/microsoft/typespec/blob/main/packages/openapi3/README.md) — `tsp compile . --emit=@typespec/openapi3`, синтаксис `emit`/`options`, опции `emitter-output-dir`, `output-file`, `file-type`, `openapi-versions` (default `["3.0.0"]`).
5. [TypeSpec: установка и первый проект](https://typespec.io/docs/) — `npm install -g @typespec/compiler`, `tsp init` (шаблон Generic REST API), `tsp compile .`, `--watch`, структура `tsp-output/@typespec/openapi3/openapi.yaml`.
6. [TypeSpec: Getting started with REST — 01 Setup](https://typespec.io/docs/getting-started/getting-started-rest/01-setup-basic-syntax/) — Node.js 22.0.0 / npm 7.0.0, `import "@typespec/http"`.
7. [TypeSpec: Configuration handbook](https://typespec.io/docs/handbook/configuration/configuration/) — discovery tspconfig.yaml, `kind: project`/`entrypoint`, флаги `--emit`/`--option`/`--output-dir`, вывод `{output-dir}/{emitter-name}`.
8. [TypeSpec: CLI handbook](https://typespec.io/docs/handbook/cli/) — команды `tsp` (compile/init/install/format/info).
9. npm registry: [@hey-api/openapi-ts](https://www.npmjs.com/package/@hey-api/openapi-ts) — 0.99.0, bin `openapi-ts`, `engines: node >= 22.18.0`, peer `typescript >= 5.5.3 || >= 6.0.0`.
10. [Hey API: Get Started](https://heyapi.dev/docs/openapi/typescript/get-started) — установка `-D -E` («initial development… pin an exact version»), Node 22+, Vite-плагин.
11. [Hey API: Configuration](https://heyapi.dev/docs/openapi/typescript/configuration) — `input`/`output`/`plugins`, дефолт «TypeScript interfaces and SDK», «all valid OpenAPI versions».
12. [Hey API: Output](https://heyapi.dev/docs/openapi/typescript/output) — состав вывода (`types.gen.ts`, `sdk.gen.ts`, `client.gen.ts`, `client/`, `core/`), fetch-клиент по умолчанию.
13. [Hey API: Fetch API client](https://heyapi.dev/docs/openapi/typescript/clients/fetch) — плагин `@hey-api/client-fetch` опционален, `setConfig({ baseUrl })`, `runtimeConfigPath`.
14. npm registry: [@hey-api/client-fetch](https://www.npmjs.com/package/@hey-api/client-fetch) — deprecated: «Starting with v0.73.0, this package is bundled directly inside @hey-api/openapi-ts».
15. npm registry: [@hey-api/vite-plugin](https://www.npmjs.com/package/@hey-api/vite-plugin) — 0.3.2, peers `vite ^5..^8`, `@hey-api/openapi-ts < 2`.
16. [Hey API: Fastify plugin](https://heyapi.dev/docs/openapi/typescript/plugins/fastify) — статус Beta, «Fastify v5 support», генерация `fastify.gen.ts` (RouteHandlers + glue).
17. [OpenAPI Generator: Generators List](https://openapi-generator.tech/docs/generators) — серверные Node.js: `nodejs-express-server` (beta), `typescript-nestjs-server` (beta); Fastify отсутствует; клиентские TS: `typescript-fetch`, `typescript-axios`, `typescript-node` и др.
18. [OpenAPI Generator: Installation](https://openapi-generator.tech/docs/installation) — npm-обёртка вокруг `.jar`, пример `npx @openapitools/openapi-generator-cli generate -i petstore.yaml -g ruby -o /tmp/test/`, Java 11+ для JAR, Docker для тех, кто не может поставить Java.
19. npm registry: [@openapitools/openapi-generator-cli](https://www.npmjs.com/package/@openapitools/openapi-generator-cli) — 2.44.0, обёртка («server stubs» в описании), `engines: node >= 22.0.0`.
20. npm registry: [fastify-openapi-glue](https://www.npmjs.com/package/fastify-openapi-glue) — 4.13.0 (2026-11-27), maintainer seriousme, fastify ^5.12.8 в devDependencies; README: плагин + генератор, «All schema and routes will be taken from the OpenApi specification», типы проекта javascript/standaloneJS.
21. Файлы репозитория: [`mise.toml`](../../mise.toml), [`package.json`](../../package.json), [`AGENTS.md`](../../AGENTS.md), [`GLOSSARY.md`](../../GLOSSARY.md), `server/package.json`, `client/package.json`, [`docs/agents/issue-tracker.md`](../agents/issue-tracker.md) — текущие задачи mise/npm, конвенции, версии Fastify/Vite/TypeScript/Vitest.
