# Календарь звонков

[![hexlet-check](https://github.com/coffeeplanter/ai-for-developers-project-386/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/coffeeplanter/ai-for-developers-project-386/actions)

Сервис записи на звонок по мотивам [Cal.com](https://cal.com/): владелец публикует доступное время, гость выбирает свободный слот и записывается на звонок без регистрации.

Учебный проект Хекслета: https://ru.hexlet.io/programs/ai-for-developers
Как это должно работать: https://files.hexlet.app/a/2ipc5m

## Стек

- Backend: Node.js + TypeScript + Fastify
- Frontend: React + Vite + TypeScript
- Тесты: Vitest (unit), Playwright (браузерные сценарии); линтер: Oxlint; форматтер: oxfmt; поиск мёртвого кода: Knip
- Окружение: mise (инструменты, задачи, daemons), hk (git-хуки), GitHub Actions (CI)
- API-контракт (TypeSpec → OpenAPI → сгенерированный SDK) подключается на шаге проектирования

## Установка

Требуется [mise](https://mise.jdx.dev/).

```bash
git clone https://github.com/coffeeplanter/ai-for-developers-project-386.git
cd ai-for-developers-project-386
mise install      # инструменты: node, hk, pitchfork
mise run deps     # npm-зависимости
mise run format   # нормализовать форматирование (после первого клона)
hk install        # git-хуки: pre-commit, pre-push
```

## Использование

```bash
mise run dev    # сервер http://localhost:3000, клиент http://localhost:5173
mise run check  # формат, линт, типы, тесты, knip, браузерные сценарии (Playwright)
mise run e2e    # точечный прогон браузерных сценариев
```

## Ограничения

Каркас приложения: бекенд и фронтенд запускаются, проверки гоняются локально и в CI. Функциональность бронирования появляется по шагам проекта.

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>

## О Хекслете

[Хекслет](https://ru.hexlet.io/) — школа программирования: авторские программы обучения с практикой, поддержкой наставников и реальными проектами, которые остаются в резюме. Этот репозиторий — один из таких проектов.
