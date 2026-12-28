# Экран «Проповедники» (админка)

**Маршрут:** `/admin/preachers` (стековый экран зоны `/admin`, `app/admin/preachers.tsx` → `pages/admin-preachers`)
**Файлы:** `src/pages/admin-preachers/ui/AdminPreachersScreen.tsx`, `PreacherRow.tsx`, `PreachersEmpty.tsx`, `PreachersSearchField.tsx`, `PreacherSkeletonList.tsx`, `PreachersListFooter.tsx`, `lib/usePreachersScreens.tsx` (опции нативной шапки)
**Статус:** готов

## Что делает

Каталог проповедников с серверным поиском по ФИО и переходом в редактор. Открывается строкой «Проповедники» блока «Дополнительно» на [главной админки](./admin-home.md) (доступна всем, кто вошёл в админку). Доменные детали — в [`../features/preachers.md`](../features/preachers.md).

## Что показывается

- Нативная шапка стека `/admin` с заголовком «Проповедники» и кнопкой «Назад» (`HeaderBackButton`, фолбэк `/admin`); `headerRight` собирает `useAdminListHeaderActions`: иконка «+», `accessibilityLabel='Создать проповедника'` (открывает редактор с id `new`), и `RefreshButton` (видна на web, спиннер по `isRefreshing`).
- Заголовок «Проповедники» и подзаголовок «ФИО и аватарка проповедника; аватарка — обложка из раздела «Обложки».» в `ListHeaderComponent` над списком.
- Поле поиска `PreachersSearchField` (`placeholder='ФИО проповедника'`, `maxLength` = лимит `search` 200, `accessibilityLabel='Поиск проповедников'`), справа — `ActivityIndicator`, пока идёт запрос.
- Строки `PreacherRow`: аватарка (`CoverImage`), при её отсутствии — брендовая заглушка (`APP_ICON_URI` + `BRAND_PLACEHOLDER_BLURHASH`), и ФИО (до 2 строк); `accessibilityLabel='Открыть проповедника <имя>'`. Строка — `TouchableItem` (кольцо фокуса) с поддержкой `listFocus` (подсветка фоном при выделении строки в списке).
- Загрузка — скелетон-строки `PreacherSkeletonList` (`PreacherRow.Skeleton` в `ListEmptyComponent`, шапка и поле поиска остаются); футер `PreachersListFooter` (индикатор дозагрузки не показывается — пагинация клиентская, см. «Откуда данные»).
- Корень обёрнут в `InsetSyncView` (`edges={INSET_SYNC_LATERAL_EDGES}`), низ — `paddingBottom: insets.bottom + INDENTS.low` (экран вне таб-группы, таб-бара нет).

## Откуда данные

- `usePreachers(search)` (`entities/preacher`): `GET /preachers?search=` (`preacherControllerFindAll`), поиск дебаунсится 300 мс, пустой запрос уходит без `search`. Серверной пагинации нет — эндпоинт отдаёт весь набор совпадений, поэтому окно страниц раскрывается на клиенте (`PREACHERS_PAGE_SIZE = 20`: `loadMore` по `onEndReached` докидывает следующий срез без сети, `isLoadingMore` всегда `false`).
- `search` — локальное состояние экрана, `refresh` (`PullToRefresh`) перезапрашивает каталог, не сбрасывая текущий список (`isRefreshing`).
- При возврате на экран (`useSilentRefetchOnFocus` → `useFocusEffect`) каталог тихо обновляется тем же `refresh`, не сбрасывая текущие строки и не показывая скелетон: изменения из редактора (создание/переименование/удаление) видны без ручного обновления. Первый фокус при монтировании пропускается — его покрывает начальная загрузка.
- Ошибка загрузки — `reportError('Не удалось загрузить проповедников')`, в пустом состоянии выводится текст «Не удалось загрузить проповедников».

## Куда можно перейти

- Тап по строке → `/admin/preachers/[id]/edit` с `id` проповедника ([admin-preacher-edit.md](./admin-preacher-edit.md)).
- Кнопка «Создать проповедника» в шапке → `/admin/preachers/[id]/edit` с `id = 'new'` — форма создания.
- «Назад» → предыдущий экран; при пустой истории навигации — фолбэк `/admin`.

## Состояния

- Загрузка: скелетон-строки `PreacherSkeletonList`.
- Пусто: `EmptyState` «Проповедников пока нет» (каталог пуст) или «Ничего не найдено» (активен поиск).
- Ошибка: текст «Не удалось загрузить проповедников» в пустом состоянии + `reportError`.
- Обновление: `PullToRefresh` (спиннер `isRefreshing`), список при этом остаётся на экране.

## Связанные документы

- [admin-preacher-edit.md](./admin-preacher-edit.md) — редактор проповедника
- [admin-home.md](./admin-home.md) — вход из блока «Дополнительно»
- [../features/preachers.md](../features/preachers.md) — домен, поиск, навигация по UUID
- [../contracts/rest-api.md](../contracts/rest-api.md) — эндпоинты `/preachers*`
- [README.md](./README.md) — индекс экранов
