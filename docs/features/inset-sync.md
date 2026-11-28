# inset-sync (stage-1 prototype)

**Слой:** нативный модуль `modules/inset-sync` + обёртка `src/shared/ui/inset-sync` + интеграция в `pages/listen`
**Статус:** экспериментальный прототип (stage 1), по умолчанию выключен

## Зачем

Ответить на вопрос stage 6.3: **доставляет ли система реальный боковой вырез (cutout) синхронно в фазе поворота, пока системные бары скрыты**, или `left` остаётся нулём до восстановления баров. Для этого нужен нативный `View`, который читает `WindowInsets` напрямую в `onApplyWindowInsets` и пишет посерийную последовательность в logcat — без JS-раундтрипа и без `react-native-safe-area-context`.

Прототип **наблюдательный**: он применяет инсеты как собственный padding, но не заменяет существующий JS-пайплайн (`useOrientationInsets` и паддинги в `ListenScreen` остаются). Это позволяет сравнить нативную последовательность с JS-последовательностью на одном устройстве.

## Устройство

### Нативная часть (`modules/inset-sync`)

Локальный Expo-модуль (как `modules/apk-installer` / `modules/audio-effects`), но с **View**: модуль регистрирует `InsetSyncView` через DSL `View(...)` в `ModuleDefinition`, отдельный `ViewManager` не нужен.

- `InsetSyncModule.kt` — `Name("InsetSync")`, `View(InsetSyncView::class)`, проп `debugLogging`, `OnViewDidUpdateProps → requestApplyInsets()`.
- `InsetSyncView.kt` — наследник `ExpoView` (это `LinearLayout`):
  - `onAttachedToWindow()` — первый проход: `requestApplyInsets()`;
  - `onApplyWindowInsets(insets)` — читает `statusBars`, `displayCutout`, `navigationBars` (платформенный `WindowInsets`, API 30+; для API < 30 — legacy-поля), считает `top/left/right = max(status, cutout)`, `bottom = max(navigation, cutout)` и **синхронно в том же проходе** применяет их через `setPadding`;
  - инсеты **не потребляются** (`return super.onApplyWindowInsets(insets)`): прототип не должен менять поведение вложенного дерева, пока JS-пайплайн продолжает получать те же сырые инсеты;
  - поворот отдельно не форсируется — система сама переотправляет инсеты; `onConfigurationChanged` пишет только маркер в лог.
- По умолчанию логирование выключено (`debugLogging = false`); включение — проп `debugLogging` на обёртке.

Формат строки (тег `INSETSYNC`):

```text
[INSETSYNC] +<delta>ms insets top=<px> left=<px> right=<px> bottom=<px> frame=<w>x<h> status=(l,t,r,b) cutout=(l,t,r,b) nav=(l,t,r,b)
```

`<delta>` — миллисекунды от предыдущего dispatch (`SystemClock.elapsedRealtime`); первая строка — `+0ms`. Отдельный маркер `[INSETSYNC] config-change orientation=<n> frame=<w>x<h>` отмечает момент, когда View увидел смену конфигурации.

### JS-обёртка (`src/shared/ui/inset-sync`)

- `InsetSyncView` — нативный view на Android; на iOS/web и при отсутствии модуля — прозрачный `View` с теми же детьми (fallback, приложение не падает).
- Нативный view резолвится один раз за JS-runtime (`acquireInsetSyncNativeView`): `isInsetSyncAvailable()` → `requireNativeView('InsetSync', 'InsetSyncView')`, ошибка резолва логируется и деградирует в fallback.
- Пропы: `children`, `debugLogging` (по умолчанию `false`).

### Интеграция

`src/pages/listen/ui/ListenScreen.tsx` оборачивает корневой `BlurBackdrop` в `InsetSyncView`; флаг `INSET_SYNC_DEBUG_LOGGING = false` в том же файле включает нативный лог. Существующие JS-инсеты (`useOrientationInsets`, паддинги контейнера) **не тронуты** — это условие сравнения stage 1.

## Как снять последовательность

1. Собрать/установить debug-сборку (`yarn build-local-debug:android`), поднять Metro и `adb reverse tcp:8081 tcp:8081`.
2. Временно поставить `INSET_SYNC_DEBUG_LOGGING = true` (JS-only, пересборка не нужна), перезагрузить экран.
3. `adb logcat -s INSETSYNC` (или `adb logcat | grep INSETSYNC`), повернуть экран 3+ раза (`settings put system user_rotation 0/1`) и снять скриншоты на 0.2/0.5/1/2 с.
4. Сопоставить первую строку после поворота со скринкастом: применён ли padding до первого видимого landscape-кадра.

## Тесты

- JS: `src/shared/ui/inset-sync/InsetSyncView.test.tsx` — нативная ветка (проп `debugLogging` доходит) и fallback без модуля.
- В jest сам модуль замокан (`__mocks__/inset-sync.js` в `setupFiles`: `isInsetSyncAvailable() === false`), поэтому в остальных тестах обёртка прозрачна; файл обёртки подменяет `acquireInsetSyncNativeView` точечно.
- Нативная часть проверяется компиляцией gradle (`yarn build-local-debug:android`); отдельного JVM-теста нет — логика целиком в Android-вызовах.

## Жизненный цикл

Это прототип, а не фича: после вердикта stage 6.3 либо нативное применение инсетов становится основным путём (тогда модуль переписывается в продакшн-вид и обёртка уходит из «Слушать»), либо прототип удаляется вместе с записью в `docs/debt.md`.
