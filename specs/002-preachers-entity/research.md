# Research: Сущность Проповедник

## D1. Домен preacher
- **Decision**: новый slice `src/entities/preacher/` — `PreacherItem { id: string; name: string; avatar: string | null }`, маппер `mapPreacherEntityToPreacherItem`, hook `usePreachers` (GET /preachers c search, пагинация как у списков).
- **Rationale**: FSD-сущность preacher; проекты (подсказки, результаты, каталог админки) используют один домен.
- **Alternatives**: держать preacher в entities/sermon — смешение сущностей; обходиться строками artist — теряются uuid и аватарки.

## D2. Сводка плейлиста: сервер vs клиент
- **Decision**: `PlaylistScreen`/`usePlaylistSearchScreen` предоставляют сводку: серверный плейлист → `playlist.durationSeconds` + `playlist.preachers` (мапперы entities/playlist); локальный плейлист (нет id сервера) → существующие `computePlaylistSummary`/`getPlaylistPreachers`. Футер получает готовую сводку (props), сырые sermons больше не нужны футеру.
- **Rationale**: сервер — истина для серверных плейлистов; локальные остаются рабочими.
- **Alternatives**: клиентский расчёт всегда — игнорирует серверные агрегаты; сервер для локальных — невозможно (данные на устройстве).

## D3. Страница проповедника: uuid + artist fallback
- **Decision**: источник — `GET /preachers/{id}/sermons` (take 20, пагинация /sermons); маршрут принимает `preacher` (uuid) или `artist` (fallback: `GET /preachers?search={artist}` → точное совпадение name → uuid). infinity-scroll и скелетоны из 001 сохраняются.
- **Rationale**: uuid стабилен; artist нужен локальным плейлистам и старым ссылкам.
- **Alternatives**: оставить artist-поиск — дубли и потеря аватарок/стабильности.

## D4. Админ-проповедники по образцу admin-covers
- **Decision**: slice `pages/admin-preachers`: каталог (ряды avatar/заглушка + name, поиск, пагинация/скролл как в covers), редактор (name input + CoverPicker с превью, delete); entry в `AdminMoreActions` («Проповедники», route `/admin/preachers`); экраны через `usePreachersScreens` в `app/admin/_layout.tsx`; маршруты `app/admin/preachers.tsx`, `app/admin/preachers/[id]/edit.tsx`.
- **Rationale**: полная аналогия covers-админки; переиспользование CoverPicker/useCoverAttach.
- **Alternatives**: tabs-размещение — covers тоже вне табов, единообразие важнее.

## D5. Поиск: подсказки и результаты
- **Decision**: подсказки — `PreacherHint[]` из distinct-values (уже в контракте): ряд = avatar/заглушка + name, тап → uuid. Результаты — `GET /preachers?search=` вместо `collectMatchingPreachers` из загруженных проповедей; тап → uuid.
- **Rationale**: uuid + аватарки приходят готовыми; клиентская сборка из sermons дублировала данные и не имела картинок.
- **Alternatives**: собрать результаты из sermon.preachers — требует загрузки всех проповедей и не даёт полного списка.

## D6. Существующие artist-строки
- **Decision**: `artist` не трогаем; preacher→artist соответствие — name. Локальные плейлисты продолжают работать по artist; preacher page резолвит uuid.
- **Rationale**: совместимость с кэшем/локальными данными; миграция — забота бэкенда.
