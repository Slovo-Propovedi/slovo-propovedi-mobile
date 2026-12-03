# Экран «Обложки» (админка)

**Маршрут:** `/admin/covers`
**Файлы:** `app/admin/covers.tsx` → реэкспорт `src/pages/admin-covers/ui/AdminCoversScreen.tsx`; регистрация стека — `src/pages/admin-covers/lib/useCoversScreens.tsx` → `app/admin/_layout.tsx`
**Статус:** готов

## Что делает

Каталог всех обложек сервера (`GET /covers`). Обложки адресуются по UUID: замена картинки сохраняет тот же `id`, поэтому список и ссылки на детали стабильны. Отсюда же загружается новая обложка, после чего открывается её страница цветов/BlurHash.

## Что показывается

- Шапка «Обложки» с подсказкой, полем «Поиск обложек» (`CoversSearchField`, `accessibilityLabel='Поиск обложек'`) и селектом сортировки (`CoversSortField` → `AdminSelect`, `accessibilityLabel='Сортировка обложек'`): «По дате загрузки» (по умолчанию), «По имени», «По идентификатору». Выбор сортировки живёт только в состоянии экрана (сбрасывается при повторном монтировании) и не сохраняется; при загрузке — прогресс-бар.
- Сетка квадратных плиток (`CoverTile`) в `FlatList` с `numColumns`: поиск по `label`/`fileName`, серверная пагинация и бесконечная прокрутка (`onEndReached` догружает следующую страницу offset += limit, конец списка определяется по `total`). Колонки разделяет горизонтальный зазор `columnWrapperStyle`, ряды — `ItemSeparatorComponent` (`CoversGridRowSeparator`) с тем же шагом (`INDENTS.low`); сепаратор рисуется только между рядами, поэтому перед футером лишнего отступа нет. Подпись плитки — **label**, а если его нет — `fileName`; подпись занимает две строки и крупнее прежней (`FONT_SIZES.base` против `sm`), чтобы человекочитаемое название читалось. Тап по плитке открывает `/admin/covers/[id]/edit`.
- Нативная шапка: «Загрузить обложку» (`cloud-upload-outline`) и кнопка «Обновить» на web.
- Состояния: первичная загрузка — спиннер (`CoversEmpty`), пусто — `EmptyState` «Обложек пока нет», пустая выдача поиска — «Ничего не найдено», ошибка — «Не удалось загрузить обложки»; в футере списка — спиннер при догрузке следующей страницы. Pull-to-refresh не переключает уже показанную сетку в состояние загрузки — у него свой индикатор. Поиск и pull-to-refresh сбрасывают offset на 0.

## Откуда данные

- `fetchCoversPage(query, offset, sortBy)` (`src/shared/api/covers.ts`) → `coversControllerFindAll({ query, limit: 30, offset, sortBy })` (`src/pages/admin-covers/lib/useCovers.ts`): ответ — конверт `CoversListDto { items, total, limit, offset }`; сервер сам фильтрует по `label`/`fileName` (регистронезависимо, wildcards литеральны) и сортирует по `sortBy`: `name` — label, иначе fileName, A→Z; `uploadedAt` — дата загрузки файла (`fileUploadedAt`), новые сверху, серверный default; `id` — uuid по убыванию. UI сортировку не повторяет. Поиск дебаунсится 400 мс; первая страница перезагружается при фокусе экрана (возврат из редактора показывает новый label), после смены поиска и после смены сортировки (обе сбрасывают offset на 0, поиск и сортировка сохраняют друг друга); `loadMore` дописывает страницы с текущими `query`/`sortBy`, пока `items.length < total`; страница, запрошенная до смены поиска или сортировки, отбрасывается и не дописывается в новый набор. Установка того же значения поиска/сортировки ничего не меняет и не создаёт новое поколение запросов: дебаунс-эхо пустого поиска при монтировании не инвалидирует первую загрузку (иначе спиннер оставался бы навсегда при ответе дольше 400 мс).
- Загрузка: `expo-document-picker` (только изображения, allow-list из `widgets/admin-form-pickers`) → `uploadSermonFile` (`POST /files`) → `coversControllerCreate({ fileName })` (идемпотентен по имени файла) → переход на страницу обложки (`src/pages/admin-covers/lib/useCreateCover.ts`).
- Цвета и BlurHash считает сервер — клиент их не вычисляет.

## Куда можно перейти

- `/admin/covers/[id]/edit` — страница цветов, BlurHash и замены изображения.

## Связанные документы

- [../contracts/rest-api.md](../contracts/rest-api.md) — обложки
- [admin-cover-edit.md](./admin-cover-edit.md)
- [admin-tools.md](./admin-tools.md)
- [README.md](./README.md) — индекс screens
