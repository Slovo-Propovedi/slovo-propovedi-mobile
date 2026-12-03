# Экран «Обложки» (админка)

**Маршрут:** `/admin/covers`
**Файлы:** `app/admin/covers.tsx` → реэкспорт `src/pages/admin-covers/ui/AdminCoversScreen.tsx`; регистрация стека — `src/pages/admin-covers/lib/useCoversScreens.tsx` → `app/admin/_layout.tsx`
**Статус:** готов

## Что делает

Каталог всех обложек сервера (`GET /covers`). Обложки адресуются по UUID: замена картинки сохраняет тот же `id`, поэтому список и ссылки на детали стабильны. Отсюда же загружается новая обложка, после чего открывается её страница цветов/BlurHash.

## Что показывается

- Шапка «Обложки» с подсказкой; при загрузке — прогресс-бар.
- Сетка квадратных плиток (`CoverTile`): изображение через `CoverImage` и имя файла. Тап по плитке открывает `/admin/covers/[id]/edit`.
- Нативная шапка: «Загрузить обложку» (`cloud-upload-outline`) и кнопка «Обновить» на web.
- Состояния: первичная загрузка — спиннер (`CoversEmpty`), пусто — `EmptyState` «Обложек пока нет», ошибка — текст «Не удалось загрузить обложки». Pull-to-refresh не переключает уже показанную (в том числе пустую) сетку в состояние загрузки — у него свой индикатор.

## Откуда данные

- `coversApi.getCovers().coversControllerFindAll` (`src/pages/admin-covers/lib/useCovers.ts`) — список `CoverDto[]`, pull-to-refresh, тихая перезагрузка после создания.
- Загрузка: `expo-document-picker` (только изображения, allow-list из `widgets/admin-form-pickers`) → `uploadSermonFile` (`POST /files`) → `coversControllerCreate({ fileName })` (идемпотентен по имени файла) → переход на страницу обложки (`src/pages/admin-covers/lib/useCreateCover.ts`).
- Цвета и BlurHash считает сервер — клиент их не вычисляет.

## Куда можно перейти

- `/admin/covers/[id]/edit` — страница цветов, BlurHash и замены изображения.

## Связанные документы

- [../contracts/rest-api.md](../contracts/rest-api.md) — обложки
- [admin-cover-edit.md](./admin-cover-edit.md)
- [admin-tools.md](./admin-tools.md)
- [README.md](./README.md) — индекс screens
