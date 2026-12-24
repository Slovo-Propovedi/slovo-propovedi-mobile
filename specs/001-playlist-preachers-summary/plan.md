# Implementation Plan: Итоги плейлиста и проповедники

**Branch**: `feat/playlist-preachers` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-playlist-preachers-summary/spec.md`

**Forgejo issue**: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/issues/165

## Summary

В конце страницы плейлиста — сводный блок (черта, «N проповедей, X часов Y минут», слайдер «Проповедники в этом плейлисте» с круглыми карточками-инициалами на пастельном фоне). Заголовок слайдера ведёт на страницу списка проповедников; карточка/элемент — на страницу проповедника, повторяющую страницу плейлиста (обложка — брендированная заглушка, без блока проповедников и кнопок хиро), со своим маршрутом и шарингом. Длительность проповеди — новое nullable-поле `duration` (секунды) на бэкенде и в OpenAPI-контракте.

## Technical Context

**Mobile**: TypeScript + React Native (Expo SDK 58), Expo Router, Reatom, Reanimated v4; FSD-архитектура (`src/{shared,entities,features,widgets,pages}` + `app/`); тесты jest-expo; API-клиент генерируется Orval из OpenAPI (`yarn api:generate`).

**Backend**: NestJS + TypeORM + PostgreSQL + MinIO; hand-written SQL-миграции `sql/migrations/NNN_*.sql` (зеркалятся в `sql/bootstrap.sql`, строка в `docs/db.md`); zod-контракт генерируется из внешнего OpenAPI (`npm run gen:schemas`).

**OpenAPI source of truth**: репозиторий `slovo-propovedi-docs`, файл `openAPI.yaml` (публикуется на docs.slovo-propovedi.ru). Все 4 схемы с полем duration правятся там.

**Testing**: jest-expo (mobile), targeted file-scoped runs во время имплементации; полный прогон — отдельная финальная задача оркестратора.

**Target Platform**: Android / iOS / web / Android TV; ввод: тач, клавиатура (Tab), D-пульт.

**Constraints**: полный прогон тестов никогда не выполняется параллельно с другим полным прогоном; билд приложения выполняет только пользователь (`yarn run:android`); prebuild требуется при изменении App Links-путей.

## Constitution Check

`CONSTITUTION` проекта не ратифицирована (файл — незаполненный шаблон). Гейты конституции неприменимы; действуют правила AGENTS.md (workflow, TDD, docs, changelog, мультиплатформенность).

## Project Structure

### Documentation (this feature)

```text
specs/001-playlist-preachers-summary/
├── plan.md              # Этот файл
├── research.md          # Решения и обоснования (Phase 0)
├── data-model.md        # Сущности и правила (Phase 1)
├── quickstart.md        # Сценарии проверки (Phase 1)
├── contracts/
│   └── rest-api.md      # Контракт API + deep-link страницы проповедника
└── tasks.md             # Phase 2 (/speckit.tasks)
```

### Source Code

```text
slovo-propovedi-mobile/
├── app/(tabs)/listen/_layout.tsx        # + Screen preacher-playlist
├── app/(tabs)/listen/preacher-playlist.tsx
├── app/(tabs)/search/_layout.tsx        # + Screen preacher-playlist (зеркало)
├── app/(tabs)/search/preacher-playlist.tsx
├── src/shared/lib/pluralize.ts          # + test
├── src/shared/lib/durationText.ts       # + test (часы/минуты, русские формы)
├── src/shared/ui/slider/                # borderRadius: boolean | number (круглые карточки)
├── src/entities/sermon/
│   ├── model/sermon.ts                  # SermonData.durationSeconds
│   └── lib/preacherDisplay.ts           # «Фамилия И.О.» + инициалы (+ test)
├── src/pages/playlist/
│   ├── lib/playlistSummary.ts           # подсчёт сводки (+ test)
│   └── ui/PlaylistSummaryFooter.tsx     # черта + счёт + слайдер (+ test)
├── src/pages/preacher-playlist/         # новый slice: экран проповедника
├── src/pages/playlist-list/             # образец простого экрана-списка
└── plugins/flavorManifests.ts           # + App Links path /listen/preacher-playlist

slovo-propovedi-backend/
├── sql/migrations/020_add_sermon_duration.sql
├── sql/bootstrap.sql                    # + duration
├── src/sermon/entities/sermon.entity.ts # + duration
├── src/sermon/dto/                      # + duration (create/update)
├── src/sermon/sermon.service.ts         # проекция PlaylistSermon + duration
└── scripts/backfill-sermon-durations.mjs

slovo-propovedi-docs/
└── openAPI.yaml                         # duration в SermonEntity/PlaylistSermon/CreateSermonDto/UpdateSermonDto
```

**Structure Decision**: переиспользуем `PlaylistScreenContent` для страницы проповедника через виртуальный плейлист (data hook + пропсы), не копируя экран; новый slice `pages/preacher-playlist` держит только отличия.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Кросс-репозитарный контракт (3 репо: docs/backend/mobile) | Поле duration проходит через OpenAPI-контракт | Изменение только в мобильном невозможно: данных длительности нет нигде |
