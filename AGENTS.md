# AGENTS.md

«Запись на звонок» — учебный сервис бронирования времени по мотивам Cal.com. Владелец публикует типы встреч и свободные слоты, гость без регистрации записывается на звонок. Сейчас в репозитории каркас; функциональность добавляется по шагам курса.

## Структура

- `server/` — бекенд: Fastify + TypeScript, порт 3000
- `client/` — фронтенд: React + Vite + TypeScript, порт 5173, `/api` проксируется на сервер
- `mise.toml` — инструменты (node, hk, pitchfork), задачи и daemons
- `hk.pkl` — git-хуки и набор проверок
- API-контракт (TypeSpec → OpenAPI → SDK) появится в `spec/` на шаге проектирования

## Команды

Всё через mise; версии зафиксированы в `mise.toml` и `package-lock.json`.

- `mise install` — установить инструменты (node, hk, pitchfork)
- `mise run deps` — установить npm-зависимости
- `mise run dev` — поднять dev-серверы; остановка `mise daemons stop`
- `mise run check` — все проверки (формат, линт, типы, тесты, knip)
- `mise run format` — автоформатирование oxfmt
- `hk install` — поставить git-хуки (pre-commit, pre-push)

## Проверки

`mise run check` последовательно: oxfmt --check → oxlint → tsc --noEmit (server и client) → vitest (server и client) → knip. CI (`.github/workflows/check.yml`) запускает ту же команду на каждый push. Хуки (`hk install`) гоняют быстрый набор на pre-commit и полный на pre-push.

## Правила

- Коммиты по Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`
- Перед коммитом `mise run check` должен быть зелёным
- Не коммитить `node_modules/`, `dist/`, файлы окружения (см. `.gitignore`)
