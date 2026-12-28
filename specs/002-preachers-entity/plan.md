# Implementation Plan: Сущность Проповедник

**Branch**: `feat/preachers-entity` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)
**Forgejo issue**: #165 (родительский) | **Spec base**: OpenAPI 0.26.1 (задеплоена), клиент перегенерирован (`1a642d1`)

## Summary

Мобайл-часть контракта Preacher: домен и мапперы (`PreacherEntity`, агрегаты `PlaylistEntity`), сводка плейлиста из серверных агрегатов (локальные плейлисты — клиентский расчёт), админ-каталог и редактор проповедников (по образцу covers), страница проповедника по preacher uuid (`GET /preachers/{id}/sermons`, infinity-scroll, скелетоны), подсказки и результаты поиска с аватарками, выбор проповедников в форме проповеди.

## Technical Context

Мобильный стек как в 001 (RN/Expo, FSD, Reatom, jest-expo). Контракт 0.26.1: `PreacherEntity` {id uuid, name ≤200, avatar url|null}, `SermonEntity.preachers[]`, `PlaylistEntity.durationSeconds|null + preachers[]`, эндпоинты `GET/POST/PATCH/DELETE /preachers*` (записи — bearer), `GET /preachers/{id}/sermons` (пагинация как `/sermons`), `PreacherHint` в distinct-values, `preacherIds` в sermon DTO. Клиент: `preachersApi`, `preachersMocks`, `preachersSchemas` (коммит `1a642d1`).

## Constitution Check
Конституция не ратифицирована — действуют правила AGENTS.md (FSD, TDD, docs, changelog, мультиплатформенность).

## Project Structure

```text
src/shared/model/domain/common.ts        # SermonShape.preachers? / PlaylistShape aggregates
src/entities/sermon/lib/mappers/         # + маппинг sermon.preachers → домен
src/entities/playlist/lib/mappers/       # + durationSeconds, preachers → PlaylistData
src/entities/preacher/                   # НОВЫЙ slice: модель (PreacherItem), маппер PreacherEntity→домен, api-hook
src/features/sermon-search/lib/          # подсказки (PreacherHint) и результаты (GET /preachers?search=)
src/features/sermon-search/ui/SearchPreacherRow.tsx  # аватарка/заглушка + uuid
src/pages/playlist/ui/PlaylistSummaryFooter.tsx      # сводка из агрегата/клиента
src/pages/playlist-preachers/            # список: из playlist.preachers (handoff) вместо вычислений
src/pages/preacher-playlist/lib/usePreacherPlaylistSource.ts  # uuid-источник + artist-резолв
src/pages/search/lib/useSearchNavigation.ts          # preacher uuid
src/pages/admin-home/ui/AdminMoreActions.tsx         # пункт «Проповедники»
src/pages/admin-preachers/               # НОВЫЙ slice: каталог + редактор (по образцу admin-covers)
app/admin/preachers.tsx, app/admin/preachers/[id]/edit.tsx  # маршруты админки
src/pages/admin-sermon-form/**           # preacher picker (US6)
```

**Structure Decision**: админ-проповедники зеркалируют admin-covers (каталог+редактор+useCoverAttach); домен preacher — новый slice `entities/preacher`; сводка — данные из агрегата, локальный fallback через существующие хелперы.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Стековая ветка (002 поверх 001) | 002 использует страницу проповедника и футер из 001 | Реbase до мержа 001 сломал бы рабочую ветку 001 |

## Notes
- research-решения по контракту зафиксированы в OpenAPI 0.26.1 (contracts = задеплоенная спека); детали — в tasks.md по каждой задаче.
