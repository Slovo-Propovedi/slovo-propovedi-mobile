# Архитектура: почему так

Этот документ объясняет **мотивацию и историю** архитектурных решений. Машино-проверяемые правила (границы FSD, порядок импортов, отсутствие точек с запятой, лимит 130 строк) уже настроены в ESLint и steiger (`check:fsd`) — здесь они не дублируются, а обосновываются. За деталями правил обращайся к [`AGENTS.md`](../AGENTS.md).

## Почему FSD (Feature-Sliced Design)

Архитектура строится на **слоях** с однонаправленными импортами (сверху вниз):

```
app/           → точка входа, реэкспорт экранов (только expo-router)
pages/         → экраны, композиция UI
widgets/       → составные UI-блоки (плавающий плеер, таб-бар, баннеры)
features/      → пользовательские взаимодействия и бизнес-логика
entities/      → доменные сущности (sermon, playlist, section, player, listening-history, offline-cache, track-list)
shared/        → переиспользуемые утилиты, UI-компоненты, инфраструктура и структурные формы типов
```

**Мотивация.** Каждый слой отвечает только за свою зону ответственности. Это даёт:

- предсказуемую навигацию по коду — по имени слоя сразу понятно место файла;
- контроль зависимостей: `shared` не может импортировать `features`, `entities` не зависит от `widgets`. Это проверяется steiger и импорт-правилами ESLint;
- переиспользование: общая логика выносится вниз, ближе к `shared`, и не дублируется в экранах.

Пример следования правилам: логика плеера живёт в `src/entities/player/`, а не в экранах. Экраны (`src/pages/listen/`) лишь читают состояние через hooks из `entities/player`, ничего не зная о внутренней реализации.

**Импорт в коде.** Внутри кода используются абсолютные импорты по слоям (`entities/player`, `shared/ui/theme`), относительные импорты запрещены между слоями. Это разворачивает физическую структуру в логическую и защищает границы слоёв. Порядок импортов (external → internal FSD → типы → относительные) проверяется плагином perfectionist.

**Публичный API слайса.** Каждый слайс экспортирует наружу только публичный контракт через **один** barrel-файл `index.ts` в корне слайса (например, `src/entities/player/index.ts`). Сегментных barrel-файлов (`ui/index.ts`, `lib/index.ts`) нет, а внутренние детали (helper-функции, внутренние атомы) наружу не экспортируются. См. [`AGENTS.md`](../AGENTS.md) → «Barrel Export Rules».

**Импорты внутри слайса — только относительные.** Файлы одного слайса импортируют друг друга через относительные пути (`./lib/usePlayer`, `../model`), а **не** через собственный barrel (`'entities/player'`). Причина: относительный путь сразу показывает, из какой части модуля берётся зависимость и насколько она «глубокая» — это делает контекст явным при чтении кода и защищает от циклических импортов через barrel. Абсолютные импорты по слоям (`'entities/player'`, `'shared/ui/theme'`) используются только при обращении к **чужим** слайсам.

**Реэкспорты — только в корневом `index.ts` слайса.** Строки `export … from` живут только в корневом barrel-файле слайса (`index.ts`). Ни в каком другом исходном файле реэкспортов нет (исключения: `@x`-сегменты, точки входа `app/` для expo-router, платформенный barrel `entities/player/lib/PlayerService/index.ts`). Если файлу нужен символ из соседнего модуля — он импортируется напрямую (`import { X } from './cacheQueueState'`), а не реэкспортируется дальше. Это же правило закрывает сегментные barrel-файлы: `ui/index.ts`/`lib/index.ts` внутри слайса не существуют, а их бывшие экспорты либо поднимаются в корневой `index.ts` (если есть внешние потребители), либо остаются внутренними с прямыми относительными импортами.

### @x cross-import (кросс-слойные импорты между слоями одного уровня)

Правило FSD: между слоями одного уровня (например, `entities/player` ↔ `entities/listening-history`) прямой импорт через barrel запрещён — это нарушает направленность зависимостей. Для таких случаев используется паттерн **@x**: в корне слайса создаётся папка `@x/` с файлами, названными по имени потребителя.

```
src/entities/listening-history/
├── @x/
│   └── player.ts       # узкий API только для entities/player
├── index.ts            # полный публичный API (для pages, widgets и т.д.)
└── ...
```

Файл `@x/player.ts` реэкспортирует только те символы из слайса-поставщика, которые нужны конкретному потребителю (`entities/player`). Потребитель импортирует по пути `'entities/listening-history/@x/player'`, а не `'entities/listening-history'`.

**Мотивация:**

- **Узость контракта** — потребитель видит только то, что ему нужно, не весь публичный API;
- **Защита от случайного использования** — невозможно импортировать внутренний символ, которого нет в `@x`;
- **Явная зависимость** — путь `@x/player` сразу говорит, для кого создан этот экспорт;
- **Изоляция изменений** — расширение полного barrel (`index.ts`) не ломает кросс-слойных импортов, если `@x` не изменён.

**Не путать с barrel-файлами:** `@x/` — это НЕ сегментные barrel-файлы (которые запрещены). Barrel в корне слайса (`index.ts`) един и служит внешним потребителям. `@x/` — это дополнительные, узкие точки входа, создаваемые по мере необходимости при кросс-слойных связях.

**Ограничение области применения (обязательное правило):** кросс-слойный `@x` разрешён **только между сущностями одного уровня** (`entities/*` ↔ `entities/*`). Для связей **feature ↔ feature** (и вообще между слайсами верхних слоёв одного уровня) `@x`-мосты **запрещены** и должны быть удалены. Вместо них применяется **dependency inversion на уровне страниц**: страница (или вышестоящий слой) передаёт в фичу onboarding-агностичные обёртки/действия как generic props, а фича остаётся полностью независимой от фичи-потребителя. Образец — страница поиска: `PillTabs` принимает `wrapItem`, `SearchResultsList` — `wrapFirstRow`/`wrapMenuButton`, а `SearchScreen` передаёт в них `OnboardingTarget`-обёртки из `pages/search/ui/searchTargets.tsx`, тогда как `ListenScreen` регистрирует tour-действия (`open-listen-search`/`type-search-query`/`press-first-sermon`/`close-sermon-playlist-picker`) через `useSearchTourActions`; сама фича `sermon-search` не импортирует `features/onboarding`. Именно так был удалён прежний мост `features/onboarding` ↔ `features/sermon-search`, а затем и последний feature-to-feature мост `features/settings-backup` ↔ `features/sermon-audio-import` (общий контракт хранения настроек импорта вынесен в `shared/model/importSettings.ts`). Легальное нисходящее направление (`widgets`/`pages` → `features`) при этом идёт **прямым импортом barrel** без `@x` (пример — `usePlayerTourActions` в `widgets/expandable-player/lib/`).

### Доменные сущности и структурные формы на границе `shared`

Канонические доменные типы и их zod-схемы живут в `entities`:

- `entities/sermon` — `SermonData`/`BookData` (`sermonSchema`, `bookSchema`, `booksArraySchema`), `AudioPlayerData` (`audioPlayerDataSchema`, `toAudioPlayerData`), перечисления групп Библии (`FetchedBooksGroupName`/`FetchedSermonsGroupName`), структурные `Fetched*`-типы, `formatSermonReference` и мапперы API → домен (`lib/mappers/`);
- `entities/playlist` — `PlaylistData` (`playlistDataSchema`/`playlistsArraySchema`) и мапперы;
- `entities/section` — `SectionData` (`sectionSchema`/`sectionsArraySchema`), `sections-cache` (`getCachedSections`/`setCachedSections` + ключ `CACHED_SECTIONS`), `fetchAllSections`, атомы секций и мапперы;
- `entities/player`, `entities/listening-history`, `entities/offline-cache` (кэш аудио, глобальная очередь закачек, персистентный реестр офлайн-проповедей), `entities/track-list` (строки списков проповедей).

**`shared` этот домен не импортирует.** `src/shared/model/domain/common.ts` держит только **структурные формы границы** — `SermonShape`, `PlaylistShape`, `SectionShape`: loose-интерфейсы для мест внутри `shared` (mock-БД `src/shared/api/db/`, `localBD`, `booksAPI`), которым нужна форма проповеди/плейлиста, но которые не могут тянуть `entities`. Канонические схемы и типы — в `entities`, а не в `shared`.

**Жёсткий инвариант: ноль импортов `entities` (и выше) в `shared`.** `shared` — нижний слой, любая зависимость вверх запрещена, **в том числе через `@x`**. Если внутри `shared` нужна форма домена — используется структурная форма из `shared/model/domain`. Инвариант защищён архитектурным линтером (`yarn check:fsd`, steiger `fsd/forbidden-imports`) и код-ревью.

Так же устроены кросс-связи между сущностями одного уровня: `entities/sermon` ↔ `entities/playlist` ↔ `entities/section` ↔ `entities/listening-history` ↔ `entities/offline-cache` общаются **только через `@x`-точки** (`entities/sermon/@x/*`, `entities/playlist/@x/*`, `entities/section/@x/*`), а не через основные barrel'ы.

### Запрет реэкспортов `shared/*` через верхние слои

Слои `entities`, `features`, `widgets`, `pages` **никогда** не реэкспортируют ничего из `shared/*` — ни через shim-файлы («файлы-прокладки», чьё содержимое сводится к `export ... from 'shared/...'`), ни через строки в barrel (`export { X } from 'shared/...'`). Запрещены реэкспорты и значений, и типов. Потребитель всегда импортирует из `shared/*` напрямую в месте использования.

```
// ❌ ЗАПРЕЩЕНО: shim-файл в entities
// src/entities/player/lib/audioPlayerData.ts
export { audioPlayerDataSchema } from 'shared/model'

// ❌ ЗАПРЕЩЕНО: строка в barrel слайса
// src/features/app-update/index.ts
export type { UpdateState } from 'shared/model'

// ✅ ПРАВИЛЬНО: прямой импорт в месте использования
import { audioPlayerDataSchema, type UpdateState } from 'shared/model'
```

Исключения (не считаются нарушением): сам `src/shared/**`; реэкспорты экранов в `app/` для expo-router (`export { X as default } from 'pages/...'`); `@x`-сегменты (кросс-слойные импорты одного уровня); реэкспорты НЕ-shared кода (например, widgets компонуют entities — легальное направление вниз).

**Мотивация:** такие реэкспорты скрывают реальные зависимости (по импорту не видно, что символ живёт в `shared`), протаскивают тяжёлые графы модулей через barrel'ы и становились причиной Metro require-циклов (инцидент player ↔ listening-history, август 2026: shim `entities/player/lib/audioPlayerData.ts` пришлось удалять, а всех потребителей переправлять на прямые импорты из `shared/model`).

### Babel module-resolver

Абсолютные импорты по слоям разворачивает `babel-plugin-module-resolver` в [`babel.config.cjs`](../babel.config.cjs): алиасы `entities`/`features`/`pages`/`shared`/`widgets` → `src/*`. Важно: Metro применяет babel-конфиг проекта **ко всем файлам, включая node_modules**, поэтому в конфиге передан кастомный `resolvePath`, который пропускает переписывание для файлов внутри node_modules. Без этого guard'а bare-импорт npm-пакета с совпадающим именем (например, пакет `entities` из цепочки react-native-svg → css-select → domutils → dom-serializer) переписывался бы в `src/entities` и ломал сборку.

## Почему «один компонент / хук / функция — отдельный файл»

Внутри слайса файлы дробятся по принципу «одна сущность — один файл»: один React-компонент, один хук или одна функция живут в отдельном файле (например, `usePlayer.ts`, `useSeekControls.ts`, `PlayerProgressBar.tsx`). Причины:

- **явный контекст при импорте** — путь к файлу однозначно говорит, что в нём лежит (`./lib/useSeekControls` → хук управления перемоткой);
- **меньше merge-конфликтов** — разные авторы реже правят один и тот же файл;
- **простой поиск** — по имени файла можно найти реализацию, не открывая весь модуль;
- **чёткая ответственность** — файл нельзя «обрасти» побочной логикой, если в нём по правилу лежит только одна сущность.

Допускаются исключения: тесно связанные мелкие хелперы можно группировать в один файл (например, `nativePlayerHelpers.ts`), если они используются только вместе. Главное — чтобы имя файла честно отражало его содержимое.

## Почему Expo Router (файловая навигация)

Навигация объявлена файловой структурой папки `app/`, а не конфигом в коде. Это:

- **один источник истины** для маршрутов — путь роута совпадает с путём файла;
- типизация маршрутов и простое глубокое линкование (`router.push` с `pathname` и `params`).

### Разделение ответственности `app/` ↔ `src/pages/`

- `app/` — **только** реэкспорты и layout'ы expo-router. Файлы в `app/` тонкие, например `app/(tabs)/listen/index.tsx` = `export default ListenScreen` из `pages/listen`.
- `src/pages/` — реальная логика экранов.

Такой разрыв нужен, чтобы код экранов оставался тестируемым и независимым от expo-router. Именно поэтому `export default` разрешён только в `app/`, а в `src/` — только именованные экспорты.

### Фактическая структура `app/`

```
app/
├── _layout.tsx          # корневой провайдер: reatomContext + ThemeProvider + ErrorBoundary
├── _RootLayout.tsx      # корневой Stack, баннер сети, диалог обновлений, hardware back
├── index.tsx            # Redirect → /listen
├── settings.tsx         # реэкспорт pages/settings
├── about.tsx            # реэкспорт pages/about
└── (tabs)/
    ├── _layout.tsx      # таб-бар + плавающий плеер (ExpandablePlayer)
    ├── listen/          # стек таба «Слушать»: index, playlist, playlist-list, my-playlists
    ├── read.tsx         # реэкспорт pages/read (таб заблокирован)
    └── more.tsx         # реэкспорт pages/more
```

> ⚠️ В `AGENTS.md` показана вложенная папка `app/read/` с `book-reader.tsx`/`books-list.tsx`. **Фактически** таких маршрутов нет — есть только `read.tsx` (одиночный таб). Экраны `pages/book-reader` и `pages/books-list` существуют, но маршруты для них не зарегистрированы. Это долг — см. [`debt.md`](./debt.md).

### Зона администратора `/admin`

Отдельная зона вне публичных табов: `app/admin/` — собственный `Stack` (`app/admin/_layout.tsx`), который при входе однократно вызывает `restoreSession` (`entities/auth`), показывает индикатор загрузки и редиректит неаутентифицированных на `/admin/login` (аутентифицированного на `/admin/login` не уводит — после входа возврат на «Ещё», см. [`features/navigation.md`](./features/navigation.md)).

- `app/admin/login.tsx` → `pages/admin-login` (вход, `signIn`).
- `app/admin/(tabs)/` → `Tabs` с тем же `CustomTabBar` (`widgets/tab-bar`), что и основные табы: вкладки `index` (Главная), `sections`, `playlists`, `sermons`. Списочные экраны «Обложки», «Инструменты», «Флаги» и «Пользователи» — стековые (`app/admin/{covers,tools,flags,users}.tsx`), как «Источники импорта»: нативная шапка с кнопкой «Назад» (фолбэк `/admin`), вход — строками «Дополнительно» на главной.
- `pages/admin-home` — главная админки (счётчики сущностей через generated API, быстрые действия); `pages/admin-invidious` — источники импорта аудио (список Invidious-инстансов, маршрут `app/admin/invidious.tsx`).
- Слайсы разделов CRUD — у каждого раздела отдельный список, форма (create/edit) и деталь:
  - `pages/admin-sections` / `admin-section-form` / `admin-section-detail`;
  - `pages/admin-playlists` / `admin-playlist-form` / `admin-playlist-detail`;
  - `pages/admin-sermons` / `admin-sermon-form` / `admin-sermon-detail`;
  - `pages/admin-users` / `admin-user-form` / `admin-user-detail`;
  - `pages/admin-covers` — каталог обложек; `pages/admin-cover-edit` — цвета/BlurHash/замена; `pages/admin-tools` — поиск файлов и осиротевшие файлы.
  Формы и детали вложены в маршруты разделов (`app/admin/<раздел>/create.tsx`, `app/admin/<раздел>/[id].tsx`, `app/admin/<раздел>/[id]/edit.tsx`) и регистрируются в стеке зоны через `useXxxScreens`-хуки (`useSectionScreens`, `usePlaylistScreens`, `useSermonScreens`, `useUserScreens`, `useInvidiousScreens`). `AdminUsersScreen` дополнительно вызывает `useRequireAdminRole` (`entities/auth`).

`CustomTabBar` обобщён: подписи берутся из `getTabLabel` (`widgets/tab-bar/ui/tabLabels.ts`), иконки — из `TabIcon`, поэтому один и тот же виджет обслуживает и публичные табы, и админские (поведение публичных табов не изменилось).

**Хранилище токенов админа.** Абстракция `secureTokenStorage` (`shared/api`) резолвится по платформе: native — `expo-secure-store` (`secureTokenStorage.native.ts`, шифрованный Keychain/Keystore), web — `secureTokenStorage.web.ts` (AES-GCM через WebCrypto, неизвлекаемый `CryptoKey` в IndexedDB; при недоступности WebCrypto/IndexedDB — только in-memory, без записи открытого текста). Общие ключи и валидация — `secureTokenStorageShared.ts`; generic-фолбэк — `secureTokenStorage.ts`. См. [`contracts/native-modules.md`](./contracts/native-modules.md) и [`contracts/storage.md`](./contracts/storage.md).

## Почему Reatom (а не Zustand/Redux)

Для состояния выбран **Reatom** (`@reatom/npm-react`, `@reatom/framework`; `@reatom/core` подключается транзитивно через framework). Причины:

- **Атомы** — минимальная единица состояния, легко читаются и переиспользуются. Пример: `src/entities/player/model.ts` (`isPlayingAtom`, `positionAtom`, `durationAtom`).
- **Экшены** — асинхронные операции с явным `ctx` (контекстом транзакции). Эффекты (запись в AsyncStorage, сброс атома через `ctx.schedule`) оформлены прямо в экшене, что делает данные детерминированными.
- Единый контекст `ctx` из `src/shared/lib/reatom-ctx/ctx.ts` прокидывается через `<reatomContext.Provider value={ctx}>` в `app/_layout.tsx`. Это позволяет использовать Reatom вне React-дерева — например, в `PlayerService` (`src/entities/player/lib/PlayerService/index.native.ts`) и в axios-интерцепторах (`src/shared/api/axiosInstance.ts`).
- Zustand и Redux Toolkit отклонены — см. [`decisions.md`](./decisions.md).

### Одно событие — одна точка изменения

Правило: изменение, затрагивающее один смысл, вносится в **одном месте** модели. Например, все атомы и экшены плеера — только в `src/entities/player/model.ts`, скачивание — в `src/entities/player/lib/download-model.ts`, состояние сети — в `src/shared/model/network.ts`. Нельзя раскидывать атомы одного домена по нескольким файлам. Это упрощает поиск и рефакторинг.

## Почему платформенные реализации `.native.ts` / `.web.ts`

Приложение собирается на iOS, Android и Web. Часть возможностей (expo-audio, экран блокировки) есть только на нативных платформах, на Web — только `HTMLAudioElement`. Для таких модулей используется суффиксный паттерн Metro/Webpack:

```
src/entities/player/lib/PlayerService/
├── index.ts        # TS-фолбэк: export { playerService } from './index.native'
├── index.native.ts # реализация на expo-audio (PlayerService)
├── index.web.ts    # реализация на HTMLAudioElement (WebPlayerService)
├── native/         # нативные вспомогательные модули (expo-audio)
└── web/            # веб-вспомогательные модули (HTMLAudioElement, Media Session API)
```

Общий `index.ts` резолвится бандлером в нужную платформенную реализацию автоматически. Наружу слайс экспортирует один и тот же контракт (`playerService`), поэтому потребители (`src/entities/player/lib/usePlayer.ts`) не знают о платформе. Платформенные точки входа `index.native.ts`/`index.web.ts` обязаны оставаться в корне `PlayerService/` — этого требует platform-resolution Metro; вспомогательные модули разложены по подпапкам `native/` и `web/`.

Web-специфика целиком (PWA, Service Worker, офлайн-кеш аудио на Cache Storage, десктопный layout, обход бага Metro lazy-bundling) — в [`features/web.md`](./features/web.md).

## Почему `PressableButton` (shared/ui/pressable-button)

Кликабельные элементы на `Pressable` используют обёртку `PressableButton` из `shared/ui/pressable-button` вместо прямого `<Pressable accessibilityRole='button'>`. Причины:

- **Единая точка правды для role**: `PressableButton` по умолчанию ставит `accessibilityRole='button'`, поэтому на web react-native-web рендерит настоящий `<button>` (Vimium-подсказки, Enter+Space). Раньше `accessibilityRole='button'` дублировался в каждом файле и легко терялся при добавлении новых кнопок.
- **Переопределение роли**: если нужна другая семантика (например, строка-ссылка в `track-list` с `ROW_ACCESSIBILITY_ROLE` = `link` на web / `button` на нативе), роль передаётся явно: `<PressableButton accessibilityRole={...}>`.
- **Правила использования**:
  - Импорт: `import { PressableButton } from 'shared/ui/pressable-button'`; внутри `shared/ui` — относительный путь (`../pressable-button`).
  - Не использовать для `TouchableOpacity`-контролов (`shared/ui/button.tsx`, `radio.tsx`, `touchable-item.tsx` и т.п.) — они уже рендерят настоящие `<button>` на web.
  - Конвертация `View`-кнопки внутри `GestureDetector` в `PressableButton` — осознанное решение: тап обрабатывает `onPress` у `Pressable`, а `GestureDetector` оставляет только Pan/прочие жесты (`Race(Tap, ·)` не должен сосуществовать с `onPress` — двойное срабатывание), press после pan нужно подавлять (см. `PlayerMiddleArea` — панель тапа сверяет дрейф указателя и глотает клик после свайпа).
  - Не вкладывать кнопки друг в друга на web: `<button>` внутри `<button>` — невалидный HTML и React-ошибка.
  - Backdrop модалки (`shared/ui/modal.tsx`) — **осознанное исключение**: обычный `Pressable` без `accessibilityRole`. Backdrop — не кнопка; роль `button` обернула бы весь диалог в `<button>` на web (вложенные кнопки + скринридер объявляет весь диалог одной кнопкой). Закрытие по тапу сохраняется через `onPress`.

### `IconButton` (shared/ui/icon-button) и `TouchableButton` (shared/ui/touchable-button)

Две обёртки поверх базовых примитивов для частых случаев:

- **`IconButton`** — кнопка только с иконкой (без текста). Базируется на `PressableButton`, но:
  - иконка передаётся через проп `Icon` (children запрещены на уровне типов);
  - `accessibilityLabel` **обязателен** на уровне типов — у иконочной кнопки нет текста, и label — единственный способ идентификации для скринридера и тестов;
  - `testID` запрещён на уровне типов (`testID?: never`) — см. AGENTS.md → Testing Guidelines;
  - встроенный press-фидбек вместо fade у `TouchableOpacity`: при нажатии добавляется `opacity: 0.6` (композиция с переданным `style`; поддерживает и статичный style, и функцию `({ pressed }) => …`). Стиль вызывающего перекрывает встроенную pressed-прозрачность (массив стилей: `pressed`-слой идёт первым, пользовательский — последним), поэтому намеренный override (например, `pressed ? currentTheme.card : 'transparent'` в `SearchSuggestions`) переопределяет её, а дублировать `opacity: 0.6` в вызывающем не нужно.
  - Импорт: `import { IconButton } from 'shared/ui/icon-button'`.
- **`TouchableButton`** — зеркало `PressableButton` для `TouchableOpacity`: по умолчанию ставит `accessibilityRole='button'` (на web RNW рендерит настоящий `<button>`), роль можно переопределить явно. Нужен там, где сохраняется fade-фидбек `activeOpacity` (таб-бар, кнопки, radio, слайдер и т.п.).
  - Импорт: `import { TouchableButton } from 'shared/ui/touchable-button'`.

**Когда что использовать:**

- иконочная кнопка (только иконка, без текста) → `IconButton` (label обязателен);
- `TouchableOpacity`-контрол, которому нужен fade-фидбек → `TouchableButton`;
- всё остальное на `Pressable` → `PressableButton`.

## Итоговая ASCII-диаграмма

```
┌────────────────────────────────────────────────────────────┐
│ app/  (только expo-router: layout'ы + реэкспорт экранов)     │
├────────────────────────────────────────────────────────────┤
│ pages/    listen  playlist  playlist-list  read             │
│           more  settings  about  book-reader  books-list    │
│           admin-login  admin-home  admin-sections          │
│           admin-section-form  admin-section-detail         │
│           admin-playlists  admin-playlist-form               │
│           admin-playlist-detail  admin-sermons              │
│           admin-sermon-form  admin-sermon-detail           │
│           admin-covers admin-cover-edit admin-tools          │
│           admin-user-detail  admin-invidious               │
├────────────────────────────────────────────────────────────┤
│ widgets/  expandable-player  tab-bar  network-status        │
│           update-status  sub-screen-header-back             │
├────────────────────────────────────────────────────────────┤
│ features/ update-notification                               │
├────────────────────────────────────────────────────────────┤
│ entities/ sermon  playlist  section  player                     │
│           listening-history  offline-cache  track-list  auth    │
├────────────────────────────────────────────────────────────┤
│ shared/   api  config  lib  mocks  model  routing  ui       │
└────────────────────────────────────────────────────────────┘
           ▲ однонаправленные импорты (сверху вниз)
```

## Связанные документы

- [`README.md`](./README.md) — правила работы с документацией.
- [`AGENTS.md`](../AGENTS.md) — конкретные правила стиля, команд и структуры.
- [`features/navigation.md`](./features/navigation.md) — детали маршрутизации.
- [`features/state.md`](./features/state.md) — паттерны Reatom.
