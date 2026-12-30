# Экран «Флаги» (админка)

**Маршруты:**

- `/admin/flags` — список фича-флагов (стековый экран `app/admin/flags.tsx` → `pages/admin-flags`, зарегистрирован в `app/admin/_layout.tsx` с нативной шапкой и кнопкой «Назад», фолбэк `/admin`)
- `/admin/flags/create` — создание флага (`app/admin/flags/create.tsx` → `pages/admin-flag-form`)
- `/admin/flags/[id]` — деталь флага (`app/admin/flags/[id].tsx` → `pages/admin-flag-detail`)
- `/admin/flags/[id]/edit` — редактирование флага (`app/admin/flags/[id]/edit.tsx` → `pages/admin-flag-form`)

**Статус:** готов

Управление фича-флагами приложения (см. [features/feature-flags.md](../features/feature-flags.md)). Доступно **только роли admin** (эндпоинты `/feature-flags` — под админ-токеном): строка «Флаги» на главной админки видна только admin, а каждый экран вызывается через `useRequireAdminRole()`. Список живёт вне таб-бара (стековый экран с шапкой, как «Источники импорта») и открывается только строкой главной. Экраны работают с **generated-типами** (`APITypes.FeatureFlag`) напрямую, как остальная админка.

## Список

- **Safe-area (боковые):** корень обёрнут в `InsetSyncView` с `edges={INSET_SYNC_LATERAL_EDGES}` — боковые края (вырез камеры слева, системный навбар справа) паддит обёртка, верх остаётся за нативной шапкой стека (двойного верхнего паддинга нет); низ — прежний `insets.bottom`. См. [../features/inset-sync.md](../features/inset-sync.md).

**Файлы:** `src/pages/admin-flags/ui/AdminFlagsScreen.tsx`, `AdminFlagsHeader.tsx`, `AdminFlagRow.tsx`, `lib/useAdminFlags.ts`

- **Что показывается:** шапка «Флаги» (`AdminFlagsHeader`) + «Управление фича-флагами приложения.» + иконка создания (`add-outline`, `accessibilityLabel='Создать флаг'`); карточки: название (`MovingText`), ключ и бейдж глобального состояния («Включён»/«Выключен»).
- **Откуда данные:** `featureFlagsControllerFindAll` (`GET /feature-flags`) → `FeatureFlagListResponse { flags }`.
- **Пагинации и поиска нет** — флагов мало, список целиком. Данные тихо обновляются при возврате на экран (`useFocusEffect`; скелетон — только до первой успешной загрузки).
- **Навигация:** тап по карточке → `/admin/flags/[id]`; иконка в шапке → `/admin/flags/create`.
- **Состояния:** загрузка — скелетон-строки (`AdminFlagRow.Skeleton`); пусто — `EmptyState` «Флагов пока нет»; ошибка — `reportError` + текст в пустом состоянии; pull-to-refresh перезагружает список.

## Деталь

**Файлы:** `src/pages/admin-flag-detail/ui/AdminFlagDetailScreen.tsx`, `FlagOverridesList.tsx`, `FlagDetailHeader.tsx`, `FlagOverridesSection.tsx`, `OverrideRow.tsx`, `OverrideUserRow.tsx`, `lib/useAdminFlagDetail.ts`, `lib/useFlagOverrides.ts`, `lib/useOverrideUsers.ts`, `lib/overrideAction.ts`

- **Что показывается:** карточка флага (название, ключ, бейдж состояния); «Редактировать» и «Удалить» — иконки в шапке (`useAdminDetailHeader`); блок «Исключения»: список существующих исключений (пользователь, значение «Включён»/«Исключён», дата создания), затем подсказка, поиск пользователей и строки с **одним тумблером эффективного состояния**. Тумблер показывает ON/OFF пользователя (grant → ON, deny → OFF, без исключения → глобальное `enabled`); рядом подпись «Включено»/«Выключено», при явном исключении — с пометкой «исключение».
- **Откуда данные:** отдельного `GET /feature-flags/{id}` нет — флаг выбирается из общего списка (`featureFlagsControllerFindAll`); список пользователей — `usersControllerFindAll` (`GET /users?page&limit=20`, клиентский поиск с дебаунсом 300мс по загруженным страницам, автодозагрузка по `onEndReached`); существующие исключения — `featureFlagsControllerFindOverrides` (`GET /feature-flags/{id}/overrides`, пустой список — валидный 200). Имена в блоке исключений резолвятся из уже загруженных пользователей (`userById` из `useOverrideUsers`), при отсутствии — показывается `userId`.
- **Исключения:** флип тумблера вычисляет минимальное действие через `resolveOverrideAction` (`lib/overrideAction.ts`): желаемое совпало с глобальным → `featureFlagsControllerDeleteOverride` (наследуем глобальное), иначе `featureFlagsControllerSetOverride` (`PUT /feature-flags/{id}/overrides/{userId}`, тело `{ value: 'grant' | 'deny' }`). После каждой успешной мутации список исключений молча перезагружается (`useFlagOverrides.refetch`), поэтому и блок существующих исключений, и подписи тумблеров остаются актуальными; результат подтверждается тостом.
- **Удаление:** `ConfirmDialog` «Удалить флаг?» → `featureFlagsControllerRemove` (`DELETE /feature-flags/{id}`) → `router.back()`; ошибка — `reportError`.
- **Навигация:** иконка «Редактировать» в шапке → `/admin/flags/[id]/edit`.
- **Состояния:** загрузка флага — `AdminContentSkeleton`; не найдено — `EmptyState` «Флаг не найден»; загрузка исключений — скелетон-строки (`OverrideRow.Skeleton`, заимствован у `AdminUserRowSkeleton`), пусто — `EmptyState` «Пока нет исключений», ошибка — текст «Не удалось загрузить исключения»; загрузка пользователей — скелетон-строки (`OverrideUserRow.Skeleton`), дозагрузка — скелетон-строка в футере, при ошибке — «Повторить загрузку».
- **Клавиатура (исключения):** список поиска пользователей скрывает клавиатуру по drag (`keyboardDismissMode='on-drag'`), тапы по тумблерам проходят при поднятой клавиатуре (`keyboardShouldPersistTaps='handled'`), а футер списка резервирует высоту клавиатуры (`KeyboardInsetPadding`) — последние строки не остаются под ней. Поиск в шапке прокручивает поле над клавиатурой: `useKeyboardFieldScroll` вешает `onScroll`/`onContentSizeChange` на `FlatList`, `FormFieldScrollProvider` раздаёт `scrollFieldIntoView` полю `FlagDetailHeader`.
- **Клавиатура (web):** список флагов и список пользователей-исключений в детали участвуют в общей roving-модели (`useAdminFlagsListFocus`, `useFlagOverridesListFocus`): одна строка/тумблер — один tab-stop, `Tab` пропускает список целиком, стрелки идут по строкам и клампятся на первой/последней строке (из списка не выходят); подсветка/кольцо — только на строке.

## Форма (создание / редактирование)

**Файлы:** `src/pages/admin-flag-form/ui/FlagForm.tsx` (+ `AdminFlagCreateScreen.tsx`, `AdminFlagEditScreen.tsx`, `FlagFormFields.tsx`), `lib/flagFormState.ts`, `lib/useFlagFormController.ts`, `lib/useAdminFlagEntity.ts`, `lib/useFlagScreens.tsx`

- **Общая форма** `FlagForm` в двух режимах; поля: **ключ** (`FormField` только в create — паттерн `^[a-z][a-z0-9-]*$`; в edit ключ read-only), **название** (`FormField`), **«Включён»** (`CheckboxField` — глобальный дефолт).
- **Кнопка «Сохранить» — в шапке экрана** (`headerRight`, `SaveButton`); шапка собирается `useAdminFormHeader`. Кнопка **disabled, пока форма не изменена** (`isDirty`: edit — сравнение с исходным снапшотом через `omitEqualFields`; create — pristine-форма disabled).
- **Мутации:** `featureFlagsControllerCreate` (`POST /feature-flags`, тело `{ key, title }` — сервер создаёт флаг **выключенным**); если тумблер включён, после создания досылается `featureFlagsControllerUpdate` (`PATCH /feature-flags/{id}`, `{ enabled: true }`). `featureFlagsControllerUpdate` в edit шлёт **только изменённые** title/enabled (ключ неизменяем, в тело не попадает).
- **Валидация (create):** ключ и название непустые, ключ — по паттерну, длины зеркалят спецификацию (ключ ≤ 100, название ≤ 200; в edit — название ≤ 200), иначе inline-ошибка + тост, отправки нет.
- **После успеха:** тост («Флаг создан»/«Флаг сохранён») и `router.back()`; ошибка — баннер в форме.
- **Режим edit:** сущность грузится до монтирования формы (`useAdminFlagEntity`), пропсы формы стабильны.

## Связанные документы

- [../features/feature-flags.md](../features/feature-flags.md) — фича-флаги (клиентский гейтинг + админ-UI)
- [../features/admin.md](../features/admin.md) — интерфейс администратора
- [../contracts/rest-api.md](../contracts/rest-api.md) — карта `/feature-flags`-эндпоинтов
- [admin-users.md](./admin-users.md) — раздел пользователей (источник списка для исключений)
- [README.md](./README.md) — индекс screens
