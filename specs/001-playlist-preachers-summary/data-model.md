# Data Model: Итоги плейлиста и проповедники

## Sermon (backend / OpenAPI)

| Поле | Тип | Правило |
|------|-----|---------|
| duration | integer \| null | Секунды; ≥ 0 при наличии; заполняется админ-формой или backfill-скриптом |

Миграция `020_add_sermon_duration.sql`: `ALTER TABLE sermon ADD COLUMN IF NOT EXISTS duration integer;` + зеркало в `bootstrap.sql` + строка в `docs/db.md`.

## Sermon (mobile domain — `SermonData`)

- `durationSeconds: number | null` — маппинг из API на границе (`mapSermonEntityToSermonData`); отсутствие → `null` (без нормализации в 0).

## PreacherDisplay (производное, без хранения)

- Источник: `SermonData.artist` (строка, как есть).
- `shortName`: «Фамилия И.» / «Фамилия И.О.» — первый токен = фамилия; из остальных токенов (макс. 2) первые буквы + точка; 1 токен → имя как есть.
- `initials`: те же буквы без фамилии, слитно (до 2 символов), для круглой карточки; 1 токен → первая буква.
- Уникальность проповедника: точное совпадение строки artist (как в существующем поиске).

## PlaylistSummary (вычисляемое)

- `count`: число проповедей плейлиста.
- `totalDurationSeconds`: сумма durationSeconds; `isComplete`: true, если durationSeconds заполнена у всех.
- Правило показа: `isComplete === true` → «X часов Y минут» (целые часы — без минут), иначе только счёт.
- Проповедники: уникальные PreacherDisplay по artist в порядке следования проповедей; пустые/blank artist исключаются.

## Маршруты / ссылки

| Что | Значение |
|-----|----------|
| Страница проповедника | `/listen/preacher-playlist?artist=<encoded>` (и в search-стеке) |
| Share URL проповедника | `${ENV.webUrl}/listen/preacher-playlist?artist=<encoded>` |
| App Links path | `+ `/listen/preacher-playlist`` → prebuild + сборка пользователем |
