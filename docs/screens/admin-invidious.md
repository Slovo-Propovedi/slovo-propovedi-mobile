# Экран «Источники импорта» (админка)

**Маршрут:** `/admin/invidious` (файл `app/admin/invidious.tsx` → реэкспорт `pages/admin-invidious`)
**Файлы:** `src/pages/admin-invidious/ui/AdminInvidiousScreen.tsx` (+ `InvidiousInstanceRow.tsx`, `styles.ts`), `lib/useInvidiousInstancesAdmin.ts`, `lib/useAddInstance.ts`, `lib/instanceUrl.ts`, `lib/useInvidiousScreens.tsx`; проверка API — `src/features/sermon-audio-import/lib/validateInvidiousInstance.ts`
**Статус:** готов

## Что делает

Управляет списком Invidious-инстансов, которые приложение предлагает при импорте аудио проповеди из YouTube/Invidious. Список хранится на бэкенде (`invidious-instances`) и отдаётся форме импорта вариантами селектора; правки на экране сохраняются полной заменой (`PUT`).

## Что показывается

- **Safe-area (боковые):** корень обёрнут в `InsetSyncView` с `edges={INSET_SYNC_LATERAL_EDGES}` — боковые края (вырез камеры слева, системный навбар справа) паддит обёртка, верх остаётся за нативной шапкой стека (двойного верхнего паддинга нет); низ — прежний `insets.bottom`. См. [../features/inset-sync.md](../features/inset-sync.md).

`AdminInvidiousScreen`:

- Заголовок «Источники импорта» и подсказка «Invidious-инстансы, которые предлагаются при импорте проповеди.».
- Строка добавления: `TextInput` «Новый инстанс» (плейсхолдер `https://`) + кнопка «Добавить» (submit по Enter). Пока идёт проверка инстанса, кнопка disabled и показывает спиннер (повторные нажатия игнорируются).
- Список `InvidiousInstanceRow`: адрес (`MovingText`) и `IconButton` «Удалить» (`trash-outline`).
- Иконка-кнопка «Сохранить» в шапке (`headerRight`, `save-outline` — дискета; спиннер во время сохранения, disabled пока список не изменён или идёт сохранение). Нижней кнопки сохранения в теле экрана нет.
- `ConfirmDialog` «Удалить инстанс?» перед удалением (удаление применяется к списку в памяти и уходит на сервер при сохранении).
- **Клавиатура:** окно под IME не сжимается (`windowSoftInputMode=pan`), контент получает клавиатурный паддинг (`KeyboardInsetPadding` по общему `keyboardScrollInsetSv`), жест по экрану скрывает клавиатуру (`keyboardDismissMode='on-drag'`), тап по «Добавить» срабатывает сразу при поднятой клавиатуре (`keyboardShouldPersistTaps='handled'`). Фокус-скролл подключён через `useKeyboardFieldScroll`: `ScrollView` слушает `onScroll`/`onContentSizeChange`, а полю строки добавления (`InvidiousAddRow.tsx`) передан `onFocus` с прокруткой поля над клавиатурой.

Экран доступен только роли admin: `useRequireAdminRole()` (не-admin редиректит на `/admin`), а вход на экран — строка «Источники импорта» в блоке «Дополнительно» (`AdminMoreActions`) на главной админки, показанная только при `isAdminUser(user)`. Экран объявлен вне таб-группы в стеке `/admin` (`useInvidiousScreens` в `app/admin/_layout.tsx`), «Назад» — `HeaderBackButton` с фолбэком `/admin`.

## Откуда данные

- `lib/useInvidiousInstancesAdmin.ts` — состояние экрана: загрузка `invidiousInstancesControllerFindAll` (`GET /invidious-instances`), правки в памяти, сохранение `invidiousInstancesControllerReplace` (`PUT /invidious-instances`, тело `{ urls }` — **полная замена**, порядок массива = порядок UI). Добавление сохраняется сразу, удаление — по иконке «Сохранить» в шапке. Оба запроса — под админ-токеном (интерцептор `axiosInstance`).
- `lib/useAddInstance.ts` — поток добавления: `validateInstanceUrl` (формат/дубликат), затем клиентская проверка API `validateInvidiousInstance(url)` из фичи `sermon-audio-import`. Проверка идёт с клиента — это тот же сетевой путь, что и скачивание аудио (на web заодно проверяется CORS): `GET {url}/api/v1/videos/dQw4w9WgXcQ?local=true` с `Accept: application/json` и браузерным `User-Agent` (`INVIDIOUS_USER_AGENT` в `invidiousSource.ts`). Успех → адрес сразу добавляется в список и сохраняется (`PUT`), тост «Источники импорта сохранены». Известный сбой (`InvidiousInstanceError`: антибот, 401/403, нет аудио, браузерный CORS-блок) → тост с причиной, запись не добавляется. Неизвестный сбой (сеть, не-JSON, таймаут) → `reportError` («Не удалось проверить доступ по API к инстансу»), запись не добавляется.
- `lib/instanceUrl.ts` — `validateInstanceUrl`: адрес обязан начинаться с `https://` (требование бэкенда) и не дублировать уже добавленные; результат `ok | invalid | duplicate`.

## Куда можно перейти

- `/admin` — «Назад» (fallback-маршрут, если истории нет).

## Состояния

- Загрузка: `AdminContentSkeleton` (шапка и поле добавления остаются).
- Пусто: `EmptyState` «Источников пока нет».
- Ошибка загрузки: текст «Не удалось загрузить источники импорта» + `reportError` (глобальный диалог с деталями).
- Ошибка сохранения: `reportError` («Не удалось сохранить источники импорта») — диалог; сохранение не сбрасывает локальные правки.
- Валидация адреса: неверный адрес/дубликат → `showToast` («Адрес должен начинаться с https://» / «Такой инстанс уже добавлен»), запись не добавляется.
- Проверка API при добавлении: известный сбой (`InvidiousInstanceError`) → `showToast` с причиной («Инстанс закрыт антиботом — API недоступен» / «Инстанс требует авторизацию — API недоступен» / «API инстанса не отдаёт аудио для тестового видео» / «Браузер не смог обратиться к API инстанса (CORS или инстанс недоступен) — импорт из браузера для этого инстанса работать не будет»), запись не добавляется; неизвестный сбой (сеть, не-JSON, таймаут) → `reportError` («Не удалось проверить доступ по API к инстансу»), запись не добавляется. На web блокировка CORS/недоступный хост бросают `TypeError: Failed to fetch` до чтения статуса — классифицируется как известный сбой; на нативе такой `TypeError` остаётся неизвестной сетевой ошибкой (диалог).
- Успех сохранения: тост «Источники импорта сохранены», список синхронизируется с ответом сервера.
- Офлайн: запросы падают в `reportError`; экран остаётся в состоянии ошибки загрузки (кэша нет).

## Связанные документы

- [../features/admin.md](../features/admin.md) — интерфейс администратора, раздел «Источники импорта»
- [../contracts/rest-api.md](../contracts/rest-api.md) — карта `/invidious-instances`-эндпоинтов
- [admin-home.md](./admin-home.md) — строка «Источники импорта» в блоке «Дополнительно»
- [README.md](./README.md) — индекс screens
