# Экран «Обложки» (админка)

**Маршрут:** `/admin/covers`
**Файлы:** `app/admin/covers.tsx` → реэкспорт `src/pages/admin-covers/ui/AdminCoversScreen.tsx`; регистрация стека — `src/pages/admin-covers/lib/useCoversScreens.tsx` → `app/admin/_layout.tsx`
**Статус:** готов

## Что делает

Каталог всех обложек сервера (`GET /covers`). Обложки адресуются по UUID: замена картинки сохраняет тот же `id`, поэтому список и ссылки на детали стабильны. Отсюда же загружается новая обложка, после чего открывается её страница цветов/BlurHash.

## Что показывается

- Шапка «Обложки» с подсказкой и полем «Поиск обложек» (`CoversSearchField`, `accessibilityLabel='Поиск обложек'`); при загрузке — прогресс-бар.
- Сетка квадратных плиток (`CoverTile`) в `FlatList` с `numColumns`: поиск по `label`/`fileName`, серверная пагинация и бесконечная прокрутка (`onEndReached` догружает следующую страницу offset += limit, конец списка определяется по `total`). Подпись плитки — **label**, а если его нет — `fileName`; подпись занимает две строки и крупнее прежней (`FONT_SIZES.base` против `sm`), чтобы человекочитаемое название читалось. Тап по плитке открывает `/admin/covers/[id]/edit`.
- Нативная шапка: «Загрузить обложку» (`cloud-upload-outline`) и кнопка «Обновить» на web.
- Состояния: первичная загрузка — спиннер (`CoversEmpty`), пусто — `EmptyState` «Обложек пока нет», пустая выдача поиска — «Ничего не найдено», ошибка — «Не удалось загрузить обложки»; в футере списка — спиннер при догрузке следующей страницы. Pull-to-refresh не переключает уже показанную сетку в состояние загрузки — у него свой индикатор. Поиск и pull-to-refresh сбрасывают offset на 0.

## Откуда данные

- `fetchCoversPage(query, offset)` (`src/shared/api/covers.ts`) → `coversControllerFindAll({ query, limit: 30, offset })` (`src/pages/admin-covers/lib/useCovers.ts`): ответ — конверт `CoversListDto { items, total, limit, offset }`; сервер сам фильтрует по `label`/`fileName` (регистронезависимо, wildcards литеральны) и сортирует (created_at DESC, id DESC). Поиск дебаунсится 400 мс; первая страница перезагружается при фокусе экрана (возврат из редактора показывает новый label), `loadMore` дописывает страницы, пока `items.length < total`.
- Загрузка: `expo-document-picker` (только изображения, allow-list из `widgets/admin-form-pickers`) → `uploadSermonFile` (`POST /files`) → `coversControllerCreate({ fileName })` (идемпотентен по имени файла) → переход на страницу обложки (`src/pages/admin-covers/lib/useCreateCover.ts`).
- Цвета и BlurHash считает сервер — клиент их не вычисляет.

## Куда можно перейти

- `/admin/covers/[id]/edit` — страница цветов, BlurHash и замены изображения.

## Связанные документы

- [../contracts/rest-api.md](../contracts/rest-api.md) — обложки
- [admin-cover-edit.md](./admin-cover-edit.md)
- [admin-tools.md](./admin-tools.md)
- [README.md](./README.md) — индекс screens
