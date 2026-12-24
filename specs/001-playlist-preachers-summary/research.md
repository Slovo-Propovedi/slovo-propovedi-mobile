# Research: Итоги плейлиста и проповедники

## D1. Поле длительности: `duration`, integer СЕКУНДЫ, nullable

- **Decision**: nullable integer seconds, имя `duration` на всех уровнях (OpenAPI `SermonEntity`, `PlaylistSermon`, `CreateSermonDto`, `UpdateSermonDto`; TypeORM `sermon.duration`; мобильный домен `SermonData.durationSeconds: number | null`).
- **Rationale**: секунды — достаточно для «X часов Y минут»; nullable честно отражает исторические данные без заполненных длительностей.
- **Alternatives**: миллисекунды (избыточная точность, путается с прогрессом); вычислять на лету в клиенте (нет данных вообще — подтверждено исследованием: в API/сущности/файлах длительности нет).

## D2. Заполнение duration: админ-форма + разовый backfill

- **Decision**: 1) админ-форма создания/редактирования проповеди в мобильном приложении вычисляет длительность загруженного аудио (метаданные аудиоэлемента на web-строне формы) и отправляет в create/update DTO; 2) исторические записи — разовый скрипт `scripts/backfill-sermon-durations.mjs` на бэкенде (music-metadata + поток из MinIO).
- **Rationale**: путь запроса не усложняется (никаких probe-ов при чтении списков); существующий bulk-импортёр не трогаем.
- **Alternatives**: lazy-probe при сериализации — отклонено: первый запрос списка (до 45 проповедей) деградирует; серверный парсинг при upload — отклонено: точка входа `POST /files` общая для всех файлов.

## D3. Отображение длительности: всё-или-ничего

- **Decision**: временная часть сводки показывается, только если у ВСЕХ проповедей плейлиста duration заполнена; иначе только «N проповедей». Целые часы — без минутной части.
- **Rationale**: частичная сумма вводит в заблуждение; прямо следует из спеки (FR-002, US1-сценарий 2).

## D4. Форматирование: shared/lib, консолидация дублей

- **Decision**: `shared/lib/pluralize.ts` (формы 1/2–4/5+) и `shared/lib/durationText.ts` (часы+минуты) с co-located тестами. Локальные копии `pluralize` в `src/pages/admin-playlist-detail/ui/PlaylistDetailHeader.tsx` и `src/pages/admin-playlists/ui/AdminPlaylistRow.tsx` — заменить на shared-хелпер (правило «Reuse Before You Write»).
- **Alternatives**: инлайн в странице плейлиста — отклонено правилом проекта.

## D5. Круглые карточки: расширение Slider вместо нового компонента

- **Decision**: `SliderItemProps.borderRadius` расширяется до `boolean | number` (число = явный радиус, boolean — прежнее поведение). Слайдер сводки передаёт `borderRadius: cardWidth / 2` и `artworkIcon` — круглый View с пастельным фоном и инициалами по центру.
- **Rationale**: минимальная обратимо-совместимая правка shared-компонента; вся геометрия/D-pad/скелетоны слайдера переиспользуются.
- **Alternatives**: отдельный компонент круглого слайдера — дублирование layout/focus логики; prop `isRound` — менее гибкий, чем явный радиус.

## D6. Пастельный фон блока: withAlpha поверх primary

- **Decision**: фон блока `withAlpha(currentTheme.primary, 0.12)`; круглые карточки — `withAlpha(currentTheme.primary, 0.18)`; текст и черта — из `palette.colors` страницы. Динамическая тема Material You: primary — строка (hex), с `withAlpha` совместимо; при PlatformColor-значении фолбэк — `currentTheme.card`.
- **Rationale**: палитра страницы из обложки (palette.bottomColor) остаётся фоном страницы; пастельный primary мягко выделяет блок в обеих темах.
- **Alternatives**: использовать `palette.colors` обложки — отклонено: комментарий в `useArtworkPalette.ts` запрещает primary обложки на этом экране.

## D7. Размещение блока: ListFooterComponent

- **Decision**: `ListFooterComponent = <><PlaylistPullBlock>…сводка…</PlaylistPullBlock><PlaylistPullFooterReserve/></>`; блок заворачивается в `PlaylistPullBlock` как строки/пустое состояние — двигается вместе с pull-жестом; reserve (после блока) сохраняет прокручиваемость при открытом поиске. Нижний отступ `contentContainerStyle.paddingBottom` (bottomChromeHeight) уже даёт «отступ-запас» под таббар/миниплеер.
- **Alternatives**: блок как последний row списка — ломает pull-модель и ключи данных; отдельный View вне списка — не прокручивается вместе со списком.

## D8. Страница проповедника: переиспользование PlaylistScreenContent

- **Decision**: новый slice `pages/preacher-playlist` с data-hook'ом, собирающим виртуальный плейлист (title = полное имя проповедника, artwork = брендированная заглушка `BRAND_IMAGE_SOURCE`/фолбэк CoverImage, sermons = все проповеди artist через существующий источник данных проповедника). Переиспользуются `PlaylistScreenContent`, `PlaylistTrackList`, collapsing header. Маршрут `/listen/preacher-playlist?artist=<encoded>` регистрируется в listen- и search-стеках (по образцу `playlist`); share URL `${ENV.webUrl}/listen/preacher-playlist?artist=…` (по образцу `buildPlaylistShareUrl`); App Links path добавляется в `plugins/flavorManifests.ts` → требуется `npx expo prebuild --platform android --clean` и сборка пользователем.
- **Rationale**: «копия страницы плейлиста» достигается реюзом, а не копипастой; отличия инкапсулированы в slice.
- **Alternatives**: копия страницы плейлиста — двойная поддержка сложного экрана; развитие простого PreacherScreen — не совпадает с запрошенным UX.

## D9. Меню и действия страницы проповедника

- **Decision**: пункты меню хедера маппируются при имплементации против фактического состава `PlaylistHeaderMenu`: пункты, действующие на проповеди (offline-кэш, добавить все в плейлист, поделиться ссылкой страницы) — сохраняются; плейлист-специфичные (publish, clear) — исключаются. Клики по проповедям — стандартная модалка действий (как в плейлисте).
- **Rationale**: FR-008 запрещает только блок проповедников и кнопки между заголовком и описанием; семантика пунктов меню должна сохраниться корректной, а не формальной.

## D10. Список проповедников плейлиста: простой экран-список

- **Decision**: по образцу `pages/playlist-list` (BlurBackdrop + прозрачный header + Back), строки с полными именами; маршрут внутри того же стека, из которого открыт плейлист. Отдельный роут для списка не шарится (спека этого не требует).
- **Alternatives**: переиспользование виджета playlist-list — данные другого типа (проповедники, не плейлисты).
