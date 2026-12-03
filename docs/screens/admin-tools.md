# Экран «Инструменты» (админка)

**Маршрут:** `/admin/tools`
**Файлы:** `app/admin/tools.tsx` → реэкспорт `src/pages/admin-tools/ui/AdminToolsScreen.tsx`; регистрация стека — `src/pages/admin-tools/lib/useToolsScreens.tsx`
**Статус:** готов

## Что делает

Утилитарный экран хранилища: поиск по файлам (`GET /files`) и очистка осиротевших файлов. Пришёл на смену блоку медиа-каталога; галерея обложек теперь живёт на `/admin/covers`.

## Что показывается

- Поле «Поиск по файлам» — клиентский фильтр по имени.
- Список файлов (`FileRow`): бейдж типа (аудио/изображение/текст), имя, размер, метка «используется».
- Блок «Осиротевшие файлы» (перенесён из медиа-каталога): скан по кнопке, строки с типом/именем/размером, поштучное удаление аудио/текста, баннер результата очистки.
- Состояния: загрузка — спиннер, пусто — `EmptyState`, ошибка — текст.

## Откуда данные

- `filesApi.getFiles().getFiles` — список файлов (`src/pages/admin-tools/lib/useAdminFiles.ts`).
- `appControllerGetOrphanedFiles` — скан; `appControllerCleanupOrphanedFiles` — best-effort очистка аудио/текста; `appControllerRemoveFile` — поштучное удаление (`src/pages/admin-tools/lib/useOrphanedFiles.ts`).
- Расширения/типы и счётчик удаляемых — `src/pages/admin-tools/lib/fileKind.ts` (изображения очисткой не удаляются).

## Куда можно перейти

- Отдельных переходов нет (утилитарный экран); возврат — нативная шапка в `/admin`.

## Связанные документы

- [../contracts/rest-api.md](../contracts/rest-api.md) — `/files`
- [admin-covers.md](./admin-covers.md)
- [README.md](./README.md) — индекс screens
