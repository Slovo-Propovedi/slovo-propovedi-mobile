# Экран «Настройки»

**Маршрут:** `/settings`
**Файлы:** `app/settings.tsx` → `export { SettingsScreen as default }` из `pages/settings`
**Статус:** готов

## Что делает

Управление настройками приложения: тема оформления, динамические цвета, виброотклик, адрес сервера API, резервная копия (экспорт/импорт локальных данных).

## Что показывается

- **Safe-area (боковые):** корень обёрнут в `InsetSyncView` с `edges={INSET_SYNC_LATERAL_EDGES}` — боковые края (вырез камеры слева, системный навбар справа) паддит обёртка, верх остаётся за нативной шапкой стека (двойного верхнего паддинга нет); низ — прежний `insets.bottom`. См. [../features/inset-sync.md](../features/inset-sync.md).

`SettingsScreen` (`src/pages/settings/ui/SettingsScreen.tsx`) — вертикальный `ScrollView` из пунктов:

- **Тема оформления** — `ThemeDialog` (шапка `ModalHeader` с крестиком «Закрыть», закрывает тем же путём, что фон/`Escape`) + `ThemeSelector` (`src/pages/settings/ui/ThemeDialog.tsx`, `ThemeSelector.tsx`, `ThemeSelectorOption.tsx`, `themeOptions.ts`): светлая / тёмная / как в системе.
- **Динамические цвета** — `DynamicColorsItem` (`src/pages/settings/ui/DynamicColorsItem.tsx`), Material You; показывается только если `isMaterialYouSupported()` (Android).
- **Виброотклик** — `HapticsSettingsItem` (`src/pages/settings/ui/HapticsSettingsItem.tsx`): глобальный переключатель вибрации при перемотке и нажатиях. На web строка показывается только при поддержке Vibration API (`isWebVibrationSupported()` из `shared/lib/haptics`); в браузерах без `navigator.vibrate` (большинство десктопов, iOS Safari) она скрыта. Обёртки `shared/lib/haptics` на web используют `navigator.vibrate`, вне поддержки — no-op.
- **Заставка экрана** — `ScreenSaverSettingsItem` (`src/pages/settings/ui/ScreenSaverSettingsItem.tsx`): только на Android TV (`isTVPlatform()`; на телефоне и web не рендерится). Строка открывает системный экран выбора заставки Android через `Linking.sendIntent('android.settings.DREAM_SETTINGS')`, где пользователь выбирает заставку приложения (`SplashDreamService` из `plugins/withTvDreamService.ts`, см. [../features/tv-navigation.md](../features/tv-navigation.md) → «Заставка экрана (системный screensaver)»). Онбординг-цель — `settings.screensaver`.
- **Обзоры и подсказки** — `ToursSettingsItem` (`src/pages/settings/ui/ToursSettingsItem.tsx`): глобальный переключатель подсказок и автопоказа обзоров. Выключение скрывает кнопку «?» на экранах (`HelpHeaderButton`) и останавливает автопоказ туров (см. [../features/onboarding.md](../features/onboarding.md)).
- **URL сервера API** — `ServerUrlSettings` (`src/pages/settings/ui/ServerUrlSettings.tsx`): аккордеон, свёрнут по умолчанию (заголовок + «Текущий: …» + шеврон), тап по строке разворачивает форму (`ServerUrlForm.tsx`): изменение/сброс адреса сервера, валидация только `https://` (иначе под полем ошибка «Адрес сервера должен начинаться с https://»), подсказка «При смене адреса вход администратора сбрасывается.» (токены не уходят на другой сервер — см. [contracts/rest-api.md](../contracts/rest-api.md)), индикатор «Сохранено!». Форма рендерится только в раскрытом состоянии (условный рендер), поэтому при сворачивании черновик сбрасывается к сохранённому значению. Заголовок-строка отдаёт `accessibilityState={{ expanded }}`.
- **Резервная копия данных** — `BackupSection` (`src/features/settings-backup/ui/BackupSection.tsx`): кнопки «Создать новый экспорт» и «Импортировать». Если папка ещё не выбрана, «Создать новый экспорт» сначала открывает системный выбор папки и затем экспортирует в неё (отмена — без действий). На Android и web с File System Access API есть строка выбора папки («Выбрать папку» / «Сменить папку») и чекбокс «Автосинхронизация»; на iOS и в браузерах без FSA строки папки и автосинхронизации скрыты (`supportsFolderSync()` = false), экспорт идёт через share sheet (iOS) или скачивание файла (web), импорт — через системный выбор файла. Диалоги: `BackupImportModeDialog` («Объединить / Заменить») и `ServerUrlChangeDialog` (подтверждение смены URL сервера из файла). Внутренние контролы обёрнуты в онбординг-цели `settings.backup-folder`/`-export`/`-import`/`-autosync` (через `renderControlWrapper`), а сценарий `backup` разворачивает секцию при старте (через `bindControls`/`expand`). Подробно — в [features/settings-backup.md](../features/settings-backup.md).
- Кнопка «?» в шапке (`renderSettingsHelpRow`, слева от кебаб-меню настроек) — онбординг/обзор возможностей (см. [../features/onboarding.md](../features/onboarding.md)).

В **теле экрана пункта админ-доступа нет**. Единственная точка входа — иконка-меню (`MaterialCommunityIcons` `dots-horizontal`) в шапке (`SettingsHeaderMenu`, `src/pages/settings/ui/SettingsHeaderMenu.tsx`; подключается как `headerRight` для маршрута `settings` в `app/_RootLayout.tsx`). По нажатию открывается `MenuDropdown` (`shared/ui/menu`) с одним пунктом: для неаутентифицированных — «Войти в аккаунт администратора» (`shield-outline`) → `useAdminEntry` (`/admin` или `/admin/login`); для аутентифицированных — «Выйти из аккаунта админа» (`log-out-outline`) → `signOut` (`entities/auth`).

> Переключателя «Кеширование проповедей» на этом экране нет: он живёт в шапке экрана [«Офлайн»](./offline.md) как переключатель-тумблер (`SermonCachingHeaderSwitch`) — рядом со списком скачанного, которым он и управляет.

## Откуда данные

- Тема: `themeModeAtom`, `dynamicColorsEnabledAtom` (из `shared/ui/theme`, слой `shared`).
- Виброотклик: `hapticsEnabledAtom` (из `shared/model`); на web пункт рендерится только при поддержке Vibration API, иначе значение остаётся в хранилище.
- Обзоры и подсказки: `toursDisabledAtom`, `setToursDisabled` (из `shared/model`, файл `src/shared/model/settings.ts`); дефолт — подсказки включены, отсутствие ключа `tours_disabled` = не выключены.
- URL сервера: `serverUrlAtom`, `setServerUrlAction` (из `shared/model`, файл `src/shared/model/settings.ts`), дефолт `DEFAULT_API_URL` из `src/shared/config`.
- Резервная копия: `backupFolderUriAtom`, `backupAutosyncEnabledAtom` (из `features/settings-backup`); данные читаются/пишутся через владельческие пути (`readHistory`/`writeHistory`, `persistMyPlaylists`, экшены темы/плеера) и скаляры из AsyncStorage. Ключи папки — `backup_dir_uri`, `backup_autosync` ([contracts/storage.md](../contracts/storage.md)).

## Куда можно перейти

- **Админ-доступ** (кебаб-меню в шапке) — `/admin` или `/admin/login` (или выход из аккаунта админа, без навигации).
- **Заставка экрана** (только Android TV) — внешний системный экран выбора заставки (`android.settings.DREAM_SETTINGS`).
- Внутри экрана — диалог темы, других переходов нет.

## Состояния

- Загрузка: данные атомов инициализируются при старте; на экране нет отдельного состояния загрузки.
- Валидация: кнопка «Сохранить» для URL активна только при изменённом значении; без изменений она неактивна (не фокусируется, не активируется с клавиатуры и не показывает «Сохранено!»). При нажатии на изменённом не-https адресе под полем показывается ошибка «Адрес сервера должен начинаться с https://».
- Резервная копия (режим папки): при недоступной сохранённой папке подзаголовок показывает «Папка недоступна — выберите заново», кнопка предлагает выбрать папку заново; при отсутствии файла в папке показывается ошибка чтения.

## Клавиатура и D-pad (web и TV)

- **Поле URL сервера (натив):** окно под IME не сжимается (`windowSoftInputMode=pan`), `ScrollView` настроек получает `KeyboardInsetPadding` и `useKeyboardFieldScroll` (`onScroll`/`onContentSizeChange`); `ServerUrlInput` через `FormFieldScrollProvider`/`useFormFieldScroll` прокручивает поле над клавиатурой при фокусе. Жест по списку скрывает клавиатуру (`keyboardDismissMode='on-drag'`), тапы срабатывают при поднятой клавиатуре (`keyboardShouldPersistTaps='handled'`).
- **Стопы и кольцо.** Каждая строка настроек («Тема оформления», «Виброотклик», «Обзоры и подсказки», «Заставка экрана» и др.) — один Tab-стоп с кольцом на весь пункт. Декоративный чекбокс (`CheckboxIndicator` у «Виброотклик», «Обзоры и подсказки», «Динамические цвета») не отдельный стоп: `focusable=false`, `pointerEvents=none`, на web `inert`; строка сама переключает значение (`Enter`/`Space`), её `accessibilityState.checked` отражает состояние. Свёрнутая `CollapsibleGroup` («Резервная копия данных», «URL сервера API») — один стоп на весь пункт; кольцо группы рисует контейнер и обводит **всю группу** в обоих состояниях, пока фокус на заголовке-переключателе (в раскрытом состоянии — вместе с телом, а не только строку заголовка), а внутренние кнопки/поля — самостоятельные стопы с собственным кольцом при фокусе. Поле URL сервера на web подавляет браузерный outline (`outlineStyle: 'none'`) и на фокусе рисует общее кольцо (`FocusRing`). Неактивные кнопки (disabled «Сохранить» без изменений, «Сбросить к значению по умолчанию» на дефолтном адресе) не фокусируются и не активируются.
- **Автофокус при открытии.** Открытие «Настроек» с клавиатуры (desktop web с клавиатурной модальностью или TV) фокусирует первый пункт «Тема оформления» сразу (с кольцом при клавиатурной модальности); открытие мышью/тапом и touch web фокус не наводят (`useSettingsOpenFocus`).
- **Порядок стопов** — как в общей таблице циклов [features/tv-navigation.md](../features/tv-navigation.md#циклы-tab-по-классам-экрана-источник-истины): `контент (строки и контролы) → кнопка пилюли → «Назад» → ? → «Меню администратора» (при админ-сессии) → wrap → контент` (таббара нет); в слитой компактной строке — контент → нижняя строка как на других экранах.

| Класс экрана | Порядок Tab (вперёд; `Shift+Tab` — точный реверс) |
| --- | --- |
| Мобильный (compact) / ПК-планшет (wide) | `контент → кнопка пилюли → «Назад» → ? → «Меню администратора» (при админ-сессии) → wrap → контент`; при клавиатурном открытии старт — «Тема оформления» |
| TV (D-pad) | контент/формы → шапка; при открытии — «Тема оформления»; полные цепочки — [features/tv-navigation.md](../features/tv-navigation.md) |

## Связанные документы

- [features/theme.md](../features/theme.md)
- [features/audio-cache.md](../features/audio-cache.md)
- [features/state.md](../features/state.md)
- [features/settings-backup.md](../features/settings-backup.md)
- [contracts/storage.md](../contracts/storage.md)
