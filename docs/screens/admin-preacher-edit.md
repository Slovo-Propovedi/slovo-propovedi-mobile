# Экран «Редактор проповедника» (админка)

**Маршрут:** `/admin/preachers/[id]/edit` (`id = 'new'` — создание; иначе редактирование), стековый экран зоны `/admin`
**Файлы:** `app/admin/preachers/[id]/edit.tsx` → `AdminPreacherEditScreen` (`src/pages/admin-preachers/ui/AdminPreacherEditScreen.tsx`), `PreacherForm.tsx`, `PreacherFormFields.tsx`, `PreacherDeleteAction.tsx`, `lib/preacherFormState.ts`, `lib/useAdminPreacherEntity.ts`
**Статус:** готов

## Что делает

Создание и редактирование проповедника (ФИО, аватарка-обложка) и удаление существующего проповедника. Открывается из каталога проповедников ([admin-preachers.md](./admin-preachers.md)). Доменные детали — в [`../features/preachers.md`](../features/preachers.md).

## Что показывается

- Нативная шапка стека `/admin` (заголовок «Проповедник» в маршруте стека; в форме — `useAdminFormHeader`): «Назад» (фолбэк `/admin/preachers`), заголовок «Создать проповедника» / «Редактировать проповедника», кнопка «Сохранить» (`SaveButton`, иконка-галочка, спиннер во время отправки) — отключена, пока форма не изменена (`isDirty` через `omitEqualFields`), и в режиме правки рядом с ней иконка «Удалить» (корзина, красная — `COLORS.error`; отключена и приглушена во время отправки; в режиме создания отсутствует).
- Форма (`PreacherForm` на `FormScrollView`, Enter отправляет):
  - **ФИО** — обязательное `FormField` (`required`, `placeholder='Например: Иван Петров'`, `maxLength` = `INPUT_LIMITS.preacher.name` = 200, inline-подсветка пустого тронутого поля);
  - **Аватарка** — `CoverPicker` (обложка из раздела «Обложки» / загрузка / ручной URL); в режиме правки при неизвестном `coverId` существующей аватарки передаётся `''`, чтобы была видна кнопка «Убрать обложку»;
  - **Диалог подтверждения удаления** (`PreacherDeleteAction`, `ConfirmDialog`) — открывается иконкой «Удалить» из шапки, только в режиме правки.
- Баннер ошибки вверху формы (текст от валидации или `getErrorMessage` от сервера).

## Откуда данные

- Режим правки: `useAdminPreacherEntity(id)` → `GET /preachers/{id}` (`preacherControllerFindOne`); ошибка загрузки — `isNotFound = true` + `reportError('Не удалось загрузить проповедника')`.
- Создание: `preacherControllerCreate` (`POST /preachers`, тело `{ name: trimmed, coverId: coverId ?? null }`).
- Обновление: `preacherControllerUpdate` (`PATCH /preachers/{id}`, тело `{ name: trimmed }`; `coverId` уходит только если обложку трогали — `null` снимает её, `undefined` оставляет текущую обложку сервера; в `PreacherEntity` id обложки нет, есть только URL аватарки).
- Удаление: `preacherControllerRemove` (`DELETE /preachers/{id}`); запускается иконкой «Удалить» в шапке (только в режиме правки, не во время сохранения), подтверждение `ConfirmDialog` («Удалить проповедника?» — заголовок и кнопка подтверждения «Удалить» красные, `COLORS.error`; сообщение с именем и пояснением, что проповеди не удаляются, а связи с ними расвязываются). Сервер расвязывает связи `sermon_preacher`; `artist` проповедей не меняется.

## Куда можно перейти

- После успешного создания/сохранения — тост «Проповедник создан» / «Проповедник сохранён» и `router.back()` в каталог.
- После удаления — тост «Проповедник удалён» и `router.back()` в каталог.
- «Назад» → предыдущий экран; при пустой истории — фолбэк `/admin/preachers`.

## Состояния

- Загрузка сущности (edit): `AdminContentSkeleton`.
- Не найдено / ошибка загрузки: `EmptyState` «Проповедник не найден» (+ `reportError` при сетевой ошибке).
- Ошибка сохранения: баннер в форме с текстом `getErrorMessage`.
- Ошибка удаления: `reportError('Не удалось удалить проповедника')`, экран остаётся; во время удаления текст подтверждения — «Удаление…».
- Валидация: пустое ФИО — «Укажите ФИО проповедника» (баннер + тост), длина больше 200 — сообщение `maxLengthError` по полю «ФИО».

## Связанные документы

- [admin-preachers.md](./admin-preachers.md) — каталог проповедников
- [admin-sermons.md](./admin-sermons.md) — мультивыбор проповедников в форме проповеди
- [../features/preachers.md](../features/preachers.md) — домен, семантика DTO, поиск, навигация
- [../contracts/rest-api.md](../contracts/rest-api.md) — эндпоинты `/preachers*`
- [../features/admin.md](../features/admin.md) — общие паттерны админки
- [README.md](./README.md) — индекс экранов
