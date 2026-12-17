# Экран «Разделы» (админка)

**Маршруты:**

- `/admin/sections` — список разделов с drag-and-drop переупорядочиванием (таб `app/admin/(tabs)/sections.tsx` → `pages/admin-sections`)
- `/admin/sections/create` — создание раздела (`app/admin/sections/create.tsx` → `pages/admin-section-form`)
- `/admin/sections/[id]` — деталь раздела (`app/admin/sections/[id].tsx` → `pages/admin-section-detail`)
- `/admin/sections/[id]/edit` — редактирование раздела (`app/admin/sections/[id]/edit.tsx` → `pages/admin-section-form`)

**Статус:** готов

Раздел — это слайдер с плейлистами на главной странице сайта. Экраны портированы из Svelte-админки (`slovo-propovedi-admin`). Доменные детали (enums, reorder, зависимость drag) — в [`../features/admin.md`](../features/admin.md).

**Ограничение платформы:** переупорядочивание работает на `react-native-draggable-flatlist` 4.0.3, а приложение несёт патч `patches/react-native-draggable-flatlist+4.0.3.patch` (замена `InteractionManager`, удалённого из ядра RN 0.88, на `requestAnimationFrame`) — см. [`../debt.md`](../debt.md).

## Список

**Файлы:** `src/pages/admin-sections/ui/AdminSectionsScreen.tsx`, `AdminSectionsHeader.tsx`, `AdminSectionRow.tsx`, `AdminSectionBadges.tsx`, `lib/useAdminSections.ts`

- **Что показывается:** шапка «Разделы» + подзаголовок + иконка-кнопка «Создать раздел» (`Ionicons add-outline`, `accessibilityLabel='Создать раздел'`) справа; список карточек: название, описание либо «N плейлистов», бейджи размера карточек и высоты (русские подписи из `entities/section` → `sectionLabels`); ручка `reorder-three` запускает drag.
- **Откуда данные:** `sectionControllerFindAll` (`GET /section`) через `sectionsApi`; reorder — `reorderSections` (`PATCH /section/reorder`, тело `{ ids }` — **полный** упорядоченный массив id).
- **Навигация:** тап по карточке → `/admin/sections/[id]`; иконка «Создать раздел» → `/admin/sections/create`.
- **Optimistic reorder:** локальное состояние перекрывает ответ сети; на каждый `onDragEnd` сначала применяется новый порядок, при ошибке — откат к прежнему + `showToast`; запрос пропускается, если порядок не изменился (`hasOrderChanged`).
- **Состояния:** загрузка списка — скелетон-строки (`AdminSectionRow.Skeleton`, шапка остаётся видимой; busy reorder — скелетон-строка в футере); пусто — `EmptyState` «Разделов пока нет»; ошибка загрузки — `reportError`; ошибка reorder — откат + тост.
- **Высота и отступ под таб-баром (web):** `DraggableFlatList` рендерит собственный контейнер без `flex` — на react-native-web он растягивается по контенту, и список не скроллится (низ обрезается `body { overflow: hidden }` из `public/index.html`). Поэтому контейнеру задан `containerStyle={styles.listContainer}` с `flex: 1`, а `paddingBottom: tabBarHeight + INDENTS.low` (без `PLAYER_SIZES.miniPlayerHeight` — в админке нет мини-плеера).
- **Клавиатура (web):** список и drag-список плейлистов в детали — общая roving-модель (`useAdminSectionsListFocus`, `useSectionDetailPlaylistsFocus`): строка — `строка ↔ drag-ручка`, `Tab` пропускает список целиком, стрелки идут по плоской ленте и выходят по админ-цепочке (`↑` с первого стопа → верхнее действие (`pageAction`)/шапка, `↓` с последнего → `miniPill`/кламп); подсветка/кольцо — только на строке.
- **Pull-to-refresh:** потягивание вниз перезагружает разделы (`useAdminSections.reload`, спиннер `isRefreshing`); фоновое обновление по фокусу остаётся молчаливым. На web — собственный тач-жест `PullToRefresh` (см. [features/web.md](../features/web.md)).
- **Инсеты корня:** корень обёрнут в `InsetSyncView` (`edges` top+left+right) — Yoga-паддинг обёртки (верх и бока) из кэша по ориентации (`useOrientationInsets`) позиционирует покой: контент меряется ровно по линии инсета; нативный слой держит тот же padded-бокс на dispatch, на каждом traversal'е и после каждого коммита (в покое — идемпотентный no-op; см. [../features/inset-sync.md](../features/inset-sync.md)).

## Деталь

**Файлы:** `src/pages/admin-section-detail/ui/AdminSectionDetailScreen.tsx`, `SectionDetailHeader.tsx`, `SectionDetailStats.tsx`, `SectionDetailStat.tsx`, `SectionDetailPlaylistRow.tsx`, `lib/useAdminSectionDetail.ts`

- **Что показывается:** заголовок (динамически в шапке через `useAdminDetailHeader`), описание; «Редактировать» и «Удалить» — иконки в шапке (`headerRight`, `useAdminDetailHeader`); сетка статистики (размер карточек, высота, расположение заголовка, строки, крупный заголовок, скруглённые углы); блок «Плейлисты раздела (N)» с drag-переупорядочиванием; строки плейлистов показывают обложку с BlurHash-заглушкой.
- **Откуда данные:** `sectionControllerFindOne` (`GET /section/{id}`); reorder — `reorderPlaylistsInSection` (`PATCH /section/{id}/playlists/reorder`, тело `{ playlistIds }`); удаление — `sectionControllerRemove` (`DELETE /section/{id}`).
- **Навигация:** иконка «Редактировать» в шапке → `/admin/sections/[id]/edit`; тап по плейлисту → `/admin/playlists/[id]` (внутри админки, не в пользовательский плеер); после удаления — `router.back()` в список + тост.
- **Удаление:** `ConfirmDialog` («Удалить раздел?») с подтверждением.
- **Состояния:** загрузка сущности — `AdminContentSkeleton`; не найдено — `EmptyState` «Раздел не найден»; нет плейлистов — `EmptyState` «Плейлистов пока нет»; ошибка reorder — откат + тост; ошибка удаления — `reportError`.
- **Высота и скролл (web):** список плейлистов раздела — тоже `DraggableFlatList`; его контейнеру задан `containerStyle={styles.listContainer}` с `flex: 1`, иначе на react-native-web список не скроллится и низ обрезается (`body { overflow: hidden }` из `public/index.html`). Экран вне таб-группы, поэтому низ закрывает `SafeAreaView` (`edges={['bottom']}`), а не таб-бар.

## Форма (создание / редактирование)

**Файлы:** `src/pages/admin-section-form/ui/SectionForm.tsx` (+ `AdminSectionCreateScreen.tsx`, `AdminSectionEditScreen.tsx`, `FormField.tsx`, `SelectField.tsx`, `SelectOptionRow.tsx`, `CheckboxField.tsx`, `PlaylistPicker.tsx`, `PlaylistPickerRow.tsx`), `lib/sectionFormState.ts`, `lib/sectionFormOptions.ts`, `lib/usePlaylistSearch.ts`, `lib/useAdminSectionEntity.ts`

- **Поля:** название (обязательно), описание (textarea, nullable); размер карточек (`small/middle/large/xLarge`), высота (`high/middle/short`), расположение заголовка (`on`/`under`/`bothOnAndUnder`) — как `SelectField` в модалке; строки (number, nullable); чекбоксы «Описание на карточке» (`isDescriptionTitleOnSlideLarge`, по умолчанию выключен при создании) и «Скруглённые углы карточек» (`borderRadius`, включены по умолчанию при создании) (`expo-checkbox`).
- **Режим edit** дополнительно: «Плейлисты раздела» — поисковый список с чекбоксами (`playlistControllerFindAll` с `search`/`sort=title`/`order=asc`, дебаунс 300мс); `selectedPlaylistIds` — источник истины, переживает поиск; выбранные плейлисты идут первыми (`orderSelectedFirst`), список грузится целиком, без пагинации.
- **Мутации:** `sectionControllerCreate` (`POST /section`) / `sectionControllerUpdate` (`PATCH /section/{id}`); в edit тело всегда содержит `playlistsIds` (пустой массив очищает состав); очищенные nullable-поля уходят как `null`.
- **Кнопка «Сохранить» — в шапке экрана** (`headerRight`, иконка-галочка `SaveButton`, хук `useAdminFormHeader`), всегда доступна при скролле; нижней кнопки отправки в теле нет. Кнопка **disabled, пока форма не изменена** (`isDirty` от `SectionForm`: в edit — сравнение с исходным снапшотом через `omitEqualFields`, в create — pristine-форма disabled).
- **Валидация:** название непустое (иначе inline-ошибка + тост); длина названия ≤ 300, описания ≤ 10000, «Строк» ≤ 100, плейлистов ≤ 1000 — иначе тост с русским сообщением, отправки нет; иконка сохранения блокируется и показывает `ActivityIndicator` во время запроса.
- **После успеха:** тост и `router.back()`; ошибка — баннер в форме.
- **Режим edit:** сущность грузится до монтирования формы (`useAdminSectionEntity`), пропсы формы стабильны.

## Связанные документы

- [../features/admin.md](../features/admin.md) — домен разделов, enums, reorder
- [../contracts/rest-api.md](../contracts/rest-api.md) — section-эндпоинты
- [admin-home.md](./admin-home.md) — вход в раздел из дашборда
- [README.md](./README.md) — индекс screens
