# Contract: REST API + ссылки (spec 001)

## Поле duration (OpenAPI — репозиторий slovo-propovedi-docs, `openAPI.yaml`)

Добавляется nullable integer (секунды) в 4 схемы:

| Схема | Изменение |
|-------|-----------|
| `SermonEntity` | `duration: integer \| null` (секунды) |
| `PlaylistSermon` | то же (проекция в плейлистах) |
| `CreateSermonDto` | опциональное `duration?: integer \| null` |
| `UpdateSermonDto` | опциональное `duration?: integer \| null` |

## Порядок регенерации

1. Правка `openAPI.yaml` (docs-репо) → публикация спеки.
2. Бэкенд: миграция `020_add_sermon_duration.sql` (+ `bootstrap.sql`, `docs/db.md`), entity/dto/service (`duration`), `npm run gen:schemas`.
3. Мобильный: `yarn api:generate` → маппинг `durationSeconds` в домене.

## Ссылки/маршруты (deep-link контракт)

| Назначение | Формат |
|-----------|--------|
| Share URL страницы проповедника | `${ENV.webUrl}/listen/preacher-playlist?artist=<encodeURIComponent(artist)>` |
| App Links path | `/listen/preacher-playlist` (добавить в `plugins/flavorManifests.ts`, затем prebuild + сборка пользователем) |
| Back-compat | существующие `/listen/playlist?playlist=…` не меняются |
