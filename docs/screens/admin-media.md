# Экран «Медиа» (админка)

**Маршруты:**

- `/admin/media` — каталог медиа-библиотеки, загрузка обложек и очистка осиротевших файлов (стековый экран `app/admin/media.tsx` → `pages/admin-media`, зарегистрирован в `app/admin/_layout.tsx` с нативной шапкой и кнопкой «Назад», фолбэк `/admin`)

**Статус:** готов

Медиа — общая библиотека файлов bucket. Сюда попадает каждое загруженное изображение (из этого экрана или из `CoverPicker`/`FileUploadField` форм проповеди и плейлиста). Экран доступен ролям **admin** и **moderator**; открывается строкой «Медиа» на главной админки и живёт вне таб-бара (стековый экран с шапкой, как «Источники импорта»). Порт Svelte-экрана «Медиафайлы» (`slovo-propovedi-admin`, `Covers.svelte`).

## Каталог

- **Safe-area (боковые):** корень обёрнут в `InsetSyncView` с `edges={INSET_SYNC_LATERAL_EDGES}` — боковые края (вырез камеры слева, системный навбар справа) паддит обёртка, верх остаётся за нативной шапкой стека (двойного верхнего паддинга нет); низ — прежний `insets.bottom`. См. [../features/inset-sync.md](../features/inset-sync.md).

**Файлы:** `src/pages/admin-media/ui/AdminMediaScreen.tsx`, `AdminMediaHeader.tsx`, `AdminMediaGridSkeleton.tsx`, `MediaTile.tsx`, `MediaViewerModal.tsx`, `lib/useAdminMedia.ts`, `lib/fileKind.ts`, `lib/usePickImage.ts`, `lib/useDroppedImageUpload.ts`

- **Что показывается:** внутриэкранная шапка «Медиа» (`AdminMediaHeader`) с иконкой-кнопкой загрузки (`cloud-upload-outline`, `accessibilityLabel='Загрузить файл'`) справа; при загрузке — прогресс-бар. Наверху страницы — блок «Осиротевшие файлы» (скан/очистка), ниже его — подзаголовок «Обложки» и сетка квадратных плиток. Число колонок считается от ширины экрана (`numColumnsFor`, целевая плитка `TARGET_TILE_SIZE = 120`, минимум 1), промежутки — `INDENTS.low`. Плитка: обложка через `expo-image`, имя файла, размер (`formatFileSize`) и бейдж «используется» при `used = true`; оверлейная кнопка удаления.
- **Откуда данные:** `getFiles` (`GET /files`) через `filesApi`; элемент — `FileMetadataDto { fileName, fileUrl, size, lastModified, used }`.
- **Навигация:** тап по плитке открывает полноэкранный просмотр (`MediaViewerModal`: `Modal` + `expo-image` `contentFit='contain'`, закрытие по X, тапу на фон и системному «назад» Android `onRequestClose`). Отдельного маршрута-детали нет.
- **Состояния:** загрузка первичного каталога — скелетон-сетка (`AdminMediaGridSkeleton`) в теле списка (`ListEmptyComponent` того же `FlatList`); шапка «Медиа» и блок осиротевших файлов видны сразу, полноэкранного раннего возврата нет. Плейсхолдер-плитка — `MediaTile.Skeleton` (composition API: скелетон объявлен в `MediaTile.tsx` и прикреплён `Object.assign(MediaTile, { Skeleton })`, геометрия берётся из тех же `styles.tile`/`styles.tileImage`/`styles.tileBody`): квадрат-обложка `tileSize`, тело с двумя строками, пульсация `useSkeletonPulse`; число плейсхолдеров — `numColumns × 4` при том же `numColumns`, что и у реального списка (без сдвига раскладки и смены числа колонок). Пусто — `EmptyState` «Обложек пока нет»; ошибка первичной загрузки — текст «Не удалось загрузить файлы» (`reportError`); ошибка загрузки — тост.
- **Pull-to-refresh:** потягивание вниз перезагружает каталог (`useAdminMedia.refresh`, спиннер `isRefreshing`; очищается в `finally` загрузчика). На web — собственный тач-жест `PullToRefresh` (см. [features/web.md](../features/web.md)).

## Загрузка

- Иконка-кнопка «Загрузить файл» в шапке открывает системный пикер (`expo-document-picker`, `accept` = `image/*`), расширение проверяется `isAllowedExtension('image', …)` из `widgets/admin-form-pickers` (не-изображение отклоняется тостом, до сети).
- Загрузка идёт через `uploadSermonFile` (`shared/api/uploadFile.ts`, multipart `POST /files`) с прогрессом по `onUploadProgress` (axios).
- **После успеха:** каталог перечитывается, тост «Обложка загружена». Новая обложка сразу доступна и в каталоге, и в пикерах форм.
- **Ошибка:** `getErrorMessage` → тост.
- **Drag & drop (только web):** на web изображение можно перетащить на страницу — грузится первое изображение из пачки (`lib/useDroppedImageUpload.ts`, тот же `uploadSermonFile`), остальные файлы игнорируются молча; если изображений среди брошенных нет — тост «Допускаются только изображения (JPEG, PNG, WebP).». При перетаскивании на весь экран выводится `DropOverlay` (`shared/ui/drop-overlay`) со строкой «Изображение (JPEG, PNG, WebP) → загрузка в библиотеку обложек», подсвеченной, если `predictDropKinds` распознал изображение по `draggedItems`; во время активной загрузки дроп игнорируется. Слушатели `window` — общий `shared/lib/file-drop` (`useFileDrop`), тот же, что у формы проповеди.

## Удаление

- Оверлейная кнопка `trash` на карточке → `ConfirmDialog` «Удалить обложку?» (имя файла в сообщении).
- **Мутация:** `appControllerRemoveFile` (`DELETE /files/{fileName}`) — удаляет изображение из каталога; тот же эндпоинт удаляет осиротевшие аудио/тексты поштучно (см. ниже).
- **409**: изображение используется как `artwork` — тост «Обложка используется в проповедях/плейлистах» (определяется через `getHttpStatus`). В остальных случаях — `getErrorMessage`.

## Осиротевшие файлы

**Файлы:** `src/pages/admin-media/ui/OrphansSection.tsx`, `OrphansBody.tsx`, `OrphanRow.tsx`, `CleanupResultBanner.tsx`, `lib/useOrphanedFiles.ts`

- Иконка-кнопка «Найти осиротевшие файлы» (`MaterialCommunityIcons magnify-remove-outline`, `accessibilityLabel='Найти осиротевшие файлы'`) справа в заголовке блока запускает скан; повторный клик пересканирует. Пока идёт скан — спиннер вместо иконки, кнопка disabled. Скан **опционален** — обходит весь bucket, поэтому не выполняется до запроса пользователя. Подсказка под заголовком объясняет, что кнопка ищет осиротевшие файлы — те, что не используются ни проповедями, ни плейлистами.
- **Откуда данные:** `appControllerGetOrphanedFiles` (`GET /files/orphans`) → `{ orphaned, count }`; элементы — `FileMetadataDto` (`used` всегда `false`).
- **Что показывается:** строки `OrphanRow` — бейдж типа (аудио/текст/изображение по расширению; `.mp3` и `.m4a` — аудио, `.pdf`/`.fb2` — текст, остальное — изображение), имя, размер; у изображений пометка «удаляется вручную из каталога».
- **Кнопка «Удалить (N)»:** `N` — число **удаляемых** осиротевших файлов (только аудио/текст; изображения не считаются). Появляется при `N > 0`.
- **Подтверждение:** `ConfirmDialog` «Удалить осиротевшие файлы?».
- **Мутация:** `appControllerCleanupOrphanedFiles` (`POST /files/orphans/cleanup`) — идемпотентная best-effort очистка `.mp3/.pdf/.fb2`; ошибка отдельного объекта не роняет запрос. После успеха список пересканируется.
- **Результат:** `CleanupResultBanner` («Удалено файлов: N») со списком неудачных (`fileName — reason`); тост «Удалено файлов: N».
- **Удаление поштучно:** у аудио/текста справа кнопка `trash` (`accessibilityLabel='Удалить {fileName}'`) → `ConfirmDialog` «Удалить файл?» → `appControllerRemoveFile` (`DELETE /files/{fileName}`); после успеха строка убирается из списка (без полного рескана bucket), тост «Файл удалён». **409** (файл ещё используется в проповеди) — тост «Файл используется в проповедях».
- **Состояния:** скан — `ActivityIndicator`; пусто — `EmptyState` «Осиротевших файлов нет»; ошибка — текст «Не удалось получить список осиротевших файлов».

## Связанные документы

- [../features/admin.md](../features/admin.md) — интерфейс администратора, загрузка файлов
- [../contracts/rest-api.md](../contracts/rest-api.md) — карта `/files`-эндпоинтов
- [admin-sermons.md](./admin-sermons.md), [admin-playlists.md](./admin-playlists.md) — формы, переиспользующие `CoverPicker`/`FileUploadField`
- [README.md](./README.md) — индекс screens
