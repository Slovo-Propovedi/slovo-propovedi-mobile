# Data Model: Сущность Проповедник

## PreacherItem (mobile domain, entities/preacher)
- `id: string` (uuid), `name: string`, `avatar: string | null`
- Источник: `PreacherEntity` (API) → `mapPreacherEntityToPreacherItem`.

## PlaylistData (server playlists) — additions
- `durationSeconds: number | null` — серверный агрегат (all-or-nothing на сервере); маппинг `apiPlaylist.durationSeconds ?? null`.
- `preachers: PreacherItem[]` — серверный уникальный список; маппинг из `apiPlaylist.preachers`.
- Локальные плейлисты: поля отсутствуют → сводка считается клиентски (`computePlaylistSummary`/`getPlaylistPreachers`).

## SermonData — additions
- `preachers?: PreacherItem[]` — mapped from `SermonEntity.preachers` (для формы проповеди/будущего UI); опционально (легаси-кэш tolerant).

## Поиск
- `PreacherHint { id, name, avatar }` — подсказки (distinct-values).
- Результаты проповедников: `PreacherItem[]` из `GET /preachers?search=`.

## Маршруты
| Что | Значение |
|-----|----------|
| Админ каталог | `/admin/preachers` |
| Админ редактор | `/admin/preachers/[id]/edit` (id = uuid; `new` для создания) |
| Страница проповедника | `/listen/preacher-playlist?preacher=<uuid>`; fallback `?artist=<artist>` |
