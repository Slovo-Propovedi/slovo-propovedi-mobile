# Проверка обновлений

**Слой:** `shared/model/update`, `shared/model/updateInstall`, `shared/model/updateOtaGate`, `shared/lib/version-check`, `shared/lib/update-service`, `widgets/update-status`, `features/app-update`, `features/update-notification`, `features/web-update`
**Статус:** готов

## OTA-обновления (expo-updates, self-hosted xprem)

Приложение обновляется по **двум независимым каналам**:

| Канал                                                                                                       | Что доставляет                                              | Как применяется                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OTA: `expo-updates` ← собственный сервер xprem (`https://ota.slovo-propovedi.ru`, протокол Expo Updates v1) | Только JS-бандл и ассеты                                    | Тихо, в фоне; новый бандл скачивается на холодном старте, при уходе в фон (включая свайп из недавних), при возврате в foreground и периодически (раз в 6 ч) в долгой foreground-сессии, а применяется при **следующем холодном старте** либо **перезапуском при простое плеера** в foreground. Без диалогов и без разрешений ОС |
| APK: Forgejo Release + in-app установка (`modules/apk-installer`)                                           | Нативный код, SDK, конфиг-плагины, разрешения, иконки/сплэш | Диалог «Доступно обновление» (см. «Самообновление (in-app)»)                                                                                                                                                                                                                                                                    |

**EAS и EAS Updates (облако Expo) по-прежнему не используются** — сервер обновлений собственный (xprem на своём VPS). `expo-updates` работает напрямую с ним по открытому протоколу, поэтому конфиг живёт в `ota.config.ts` (`runtimeVersion`, блок `updates`), который `app.config.ts` подмешивает в общий конфиг, — а не в EAS-профилях.

### runtimeVersion — фиксированный литерал

`ota.config.ts` задаёт `runtimeVersion` **строковым литералом** (не `pkg.version`): литерал гейтит доставку — манифест с другим `runtimeVersion` устройству не предлагается.

- **Меняется только вместе с нативным кодом:** апгрейд Expo SDK / React Native, добавление-обновление нативной зависимости, изменение конфиг-плагинов (`plugins/*.ts`), разрешений, иконок/сплэша. Тогда же выпускается новый APK.
- **Не меняется для JS-only правок** (экраны, логика, стили, тексты): такой бандл уходит по OTA и совместим с уже установленными сборками.
- **Подъём литерала автоматический — его делает `bump-version`.** `node scripts/bump-version.mjs` (см. [`conventions.md`](../conventions.md) → «Версионирование и релизы») до коммита диффит `HEAD` (только закоммиченное — незакоммиченные файлы в релиз не попадают) против последнего тега тем же `scripts/ci/detect-native-changes.sh`, что и CI: нативные изменения → `RUNTIME_VERSION` становится равным новой версии приложения (конвенция: приложение X.Y.Z поставляется с runtime X.Y.Z), js-only → литерал остаётся прежним. Правка попадает в тот же bump-коммит (скрипт коммитит только переписанные им файлы), ручной бамп не нужен. В native-режиме вместе с `RUNTIME_VERSION` переписываются его нативные зеркала: `expo_runtime_version` в `android/app/src/main/res/values/strings.xml` и `EXUpdatesRuntimeVersion` в `ios/SlovoPropovedi/Supporting/Expo.plist` — оба попадают в бинарник при сборке, CI перегенерирует их prebuild'ом из `ota.config.ts`, а закоммиченные копии важны для локальных сборок.
- **CI-guard'ы — страховка для ручного тегирования.** Job `changes` в `.forgejo/workflows/release.yml` диффит тег против предыдущего: если затронуты нативные пути (`android/`, `ios/`, `plugins/`, `modules/`, `patches/`, `yarn.lock`, `app.config.ts`, `ota.config.ts`; `build.gradle` и `*.pbxproj` проверяются по содержимому — строки версий нативными изменениями не считаются, а тесты конфиг-плагинов `plugins/**/*.test.*` нативными не считаются: prebuild исполняет исходники плагинов, не их тесты), а `RUNTIME_VERSION` не изменился — job падает с `::error::Native paths changed but RUNTIME_VERSION (ota.config.ts) was not bumped — use yarn bump-version, it manages RUNTIME_VERSION automatically`. От `changes` зависят **все** job'ы (`create-release`, `build-remote`, `android-package`, `web-package`, `publish-release`, `ota`), поэтому красный guard блокирует весь релиз: тег, поставленный в обход скрипта, не проскочит молча. Дополнительно job `create-release` (работает только в native-режиме) сверяет оба нативных зеркала с тегом: `expo_runtime_version` в `android/app/src/main/res/values/strings.xml` и `EXUpdatesRuntimeVersion` в `ios/SlovoPropovedi/Supporting/Expo.plist`, и падает при расхождении — та же страховка, но уже по закоммиченным нативным зеркалам.
- `ota.config.ts` в списке нативных путей намеренно: его блок `updates.*` и сам `RUNTIME_VERSION` запекаются в бинарник.
- `patches/` в списке нативных путей по той же причине: патчи patch-package — нативный код (Kotlin/Swift), который применяется в `node_modules` при установке/сборке и попадает в APK.

### Поведение проверки на устройстве

Блок `updates` в `ota.config.ts`:

- `checkAutomatically: 'ON_LOAD'` — манифест проверяется при каждом холодном старте (на Android транслируется в `ALWAYS`); холодный старт остаётся страховкой, дополнительно бандл проверяется в foreground (см. «Проверка OTA в foreground»);
- `fallbackToCacheTimeout: 0` — старт **никогда не ждёт** загрузку: скачивание идёт в фоне, а найденный бандл применяется при следующем запуске либо сразу, если плеер простаивает (никаких «обновитесь сейчас», см. «Тихое автоприменение скачанного бандла»);
- `requestHeaders` — идентификация приложения/канала на сервере (см. ниже).

Встроенный бандл (`Updates.isEmbeddedLaunch === true`) остаётся рабочим всегда: если сервер недоступен, приложение просто запускается на том, что есть. На web OTA не работает вовсе — PWA обновляется через Service Worker (`expo-updates` импортируется лениво и в web-сборке не вычисляется, см. «OTA-aware гейт»).

### Тихое автоприменение скачанного бандла

Android-сервис медиаплеера держит процесс живым после свайпа приложения из недавних, поэтому скачанный OTA-бандл мог ждать холодного старта неограниченно долго (вплоть до Force stop). Теперь, пока бандл скачан и ждёт применения, а приложение в foreground и плеер не играет, оно через 5 секунд тишины само вызывает `Updates.reloadAsync()` и запускается на новом бандле. Скачанный в фоне бандл не перезагружает свёрнутое приложение — reload дожидается возврата в foreground (`isAppActive` в гейте; см. «Проверка OTA в foreground»). Реализация — `useOtaAutoApply` в `features/app-update` (нативная ветка; на web и прочих платформах хук — пустая заглушка). Экран перезагрузки через `reloadScreenOptions` рисует ту же схема-зависимую пару контурных знаков, что и стартовый сплэш web (`prefers-color-scheme`): в light — `assets/light-splash-icon.png` (тёмный контур) на статичном фирменном холсте `#f16031` (`LightTheme.primary`), в dark — `assets/dark-splash-icon.png` (акцентный контур) на чёрном `#000` (`DarkTheme.background`); картинка в режиме `contain` поверх холста, стандартные белый фон и синий спиннер expo-updates отключены; иконка передаётся с явными размерами 152×152dp — паритет с нативным сплешем (без них expo-updates растягивает PNG на весь экран). Раньше в light рисовался полный холст `assets/splash.png` с лого приложения — теперь там только контурный знак. Оба контурных файла генерирует `scripts/create-dark-splash-icon.mjs` из `assets/splash.png` (тот же скрипт делает варианты для web-сплэша). Нативный сплеш холодного старта (`app.config.ts` → `expo-splash-screen`) не менялся: в light он по-прежнему использует полный `assets/splash.png`, а в dark — тот же `assets/dark-splash-icon.png` на чёрном, поэтому на тёмной теме холодный старт и экран перезагрузки совпадают, а на светлой — различаются (полный холст против контурного знака). Сам стартовый сплэш удерживается JS до готовности контента и гидратации темы, а фон под ним до release совпадает с цветом сплэша (см. [inset-sync.md](./inset-sync.md) → «Сплэш-гейт» и [theme.md](./theme.md) → «Гидратация темы и стартовый сплэш»); нативный `windowBackground` окна остаётся долгом (см. [debt.md](../debt.md)). Обе картинки предзагружаются в локальные файлы через `expo-asset` (`downloadAsync` → `localUri`) в `applyReload` (`useOtaAutoApply/index.native.ts`) сразу парой, поэтому смена темы не запускает повторное скачивание — каждый перезапуск берёт готовый URI нужной схемы. Нативный ReloadScreen читает только реальные файлы (`BitmapFactory.decodeFile`), а не ресурсы APK; если ассет не удалось материализовать, перезагрузка всё равно идёт — без картинки, на фоне темы. Фон экрана перезагрузки берётся из **статических** палитр (`LightTheme.primary` / `DarkTheme.background`), а не из активной темы: при включённых динамических цветах Material You (Android 12+) `currentTheme.primary` — производный от обоев цвет, и холст терял бы фирменный оранжевый. Статический холст совпадает с фоном нативного сплэша холодного старта (`app.config.ts`: light `#f16031`, dark `#000000`) независимо от Material You; различается только картинка (полный холст против контурного знака).

**Экран перезагрузки рисует уходящий бандл, а не применяемый.** `reloadScreenOptions` передаёт нативному менеджеру (`ReloadScreenManager` в expo-updates) тот JS-бандл, который ещё запущен в момент `reloadAsync`, поэтому визуальные правки самого reload-экрана (цвета, иконки) становятся видимыми не в том обновлении, которое их принесло, а в следующем: обновление N рисуется кодом бандла N−1. Практическое следствие: после релиза, меняющего вид reload-экрана, ожидается ровно один показ старого вида (при применении этого релиза), и только следующий OTA покажет новый.

Гейты проверяет чистая функция `decideOtaAutoApply` (`shared/model/updateOtaAutoApply`):

- приложение в foreground (`AppState` → `active`): свёрнутое приложение не перезагружается, таймер взводится заново на возврате;
- бандл действительно ждёт применения (`isUpdatePending`) и загрузка не идёт (`isDownloading`);
- плеер не играет (`isPlayingAtom`): пауза длиннее 5 секунд считается простоем, возобновление воспроизведения отменяет таймер;
- не открыт диалог обновления и не идёт процесс установки APK (`updateDialogVisibleAtom`, `isBusyUpdateState`);
- перезапуск ещё не выполняется (`isRestarting`);
- этот `updateId` ещё не применялся в текущей сессии — одна попытка на бандл; более новый `updateId` снова взводит таймер.

Провал `reloadAsync` (например, `expo-updates` выключен в этой сборке) логируется через `console.warn` и ничего не ломает: бандл всё равно применится на следующем холодном старте. Цикла нет: после перезапуска запущен именно этот бандл, поэтому `isUpdatePending` равен `false`. ROLLBACK-директивы (откат на встроенный бандл) тихо не применяются — они дожидаются следующего холодного старта.

Покрытие тихого авто-применения — хук-уровневый `src/features/app-update/lib/useOtaAutoApply/index.native.test.tsx`: one-shot перезапуск, отсечение ROLLBACK, перевзвод 5-секундной задержки при паузе и возобновлении воспроизведения, ожидание foreground при скачанном в фоне бандле (чистый гейт — `src/shared/model/updateOtaAutoApply.test.ts`).

### Проверка OTA в foreground и при уходе в фон (скачивание в фоне, применение на следующем старте)

Android-сервис медиаплеера держит процесс живым, а на TV приложение может сутками оставаться в foreground без цикла background→active, поэтому `ON_LOAD` холодного старта сам по себе новых бандлов не находит. Хук `useOtaForegroundCheck` (`features/app-update`, нативная ветка; на web — пустая заглушка, PWA обновляется через Service Worker) смонтирован в `app/_RootLayout.tsx` рядом с `useOtaAutoApply`:

- **Возврат в foreground** (`AppState`: `inactive|background` → `active`) запускает проверку. Первое `active` холодного старта (гидратация — `ON_LOAD` уже проверил манифест) игнорируется: хук реагирует только на реальный переход из неактивного состояния.
- **Уход в фон** (`AppState`: `active` → `background`) запускает ту же `checkAndDownloadOtaUpdate()` — **только скачивание, без применения**. Смысл: при свайпе из недавних Android уничтожает Activity, но `AppState` отдаёт `background` до/вокруг уничтожения, а медиа-сервис может держать процесс живым достаточно, чтобы JS успел скачать бандл; следующий холодный старт применяет его через `ON_LOAD`/`useOtaAutoApply` без дополнительного ожидания. Надёжного JS-колбэка на само уничтожение процесса нет — убитый процесс не исполняет код, этот случай уже закрыт `ON_LOAD` следующего старта (семантика «скачать при закрытии/уходе в фон — применить при следующем запуске»). Если процесс выжил и пользователь вернулся, resume-проверка и авто-применение в foreground доводят обновление. Проверка одна на эпизод фона: переход `active` → `background` происходит один раз, повторные события фона в том же эпизоде (multi-window) отсекает тот же троттлинг.
- **Периодический таймер** `OTA_FOREGROUND_CHECK_PERIOD_MS = 6 ч` работает, пока приложение в foreground, и очищается на background/unmount — закрывает TV, где нет возврата в приложение.
- **Гейт** `decideOtaForegroundCheck` (`src/shared/model/updateOtaForegroundCheck.ts`) получает `trigger` (`foreground` | `background`): проверка пропускается, пока открыт диалог обновления или идёт установка APK (`updateDialogVisibleAtom`, `isBusyUpdateState`), идёт OTA-reload (`useUpdates().isRestarting`), либо с прошлой проверки прошло меньше `OTA_FOREGROUND_CHECK_THROTTLE_MS = 15 мин`. Играющий плеер (`isPlayingAtom`) пропускает **только обычную foreground-проверку**; фоновая загрузка и форсированный resume-retry при играющем аудио не пропускаются — это безопасно и полезно (свайп во время воспроизведения тоже скачивает новый бандл). Пропуск из-за занятости окно троттлинга не расходует; окно отсчитывается от момента запуска проверки и общее для обоих триггеров. Провал фоновой проверки/загрузки взводит session-only флаг `otaResumeCheckRequiredAtom` (не персистится: смерть процесса закрывает холодный `ON_LOAD`, первый `active` холодного старта по-прежнему игнорируется), и следующий warm resume проверяет вне 15-минутного троттлинга, снимая флаг при запуске проверки (сбой форсированной проверки взводит его снова); busy-пропуск фона флаг не взводит. Проверки/скачивания в фоне при играющем аудио не влияют на воспроизведение; применение откладывается до остановки воспроизведения.
- **Общая проверка и загрузка** — `checkAndDownloadOtaUpdate` в `src/shared/model/updateOtaStatus.ts`: `checkForUpdateAsync()` выполняется через single-flight (одна in-flight проверка на приложение — её же переиспользует гейт подавления APK-диалога `isOtaUpdateAvailable`), при `isAvailable === true` вызывается `fetchUpdateAsync()` (тоже single-flight), который скачивает бандл. Дальше `useUpdates()` переводит бандл в `isUpdatePending`, и существующий `useOtaAutoApply` применяет его через 5 секунд простоя — отдельной логики применения нет. Ошибки check/download перехватываются, пишутся в `console.warn` и не ломают UX (offline/Expo Go); `checkAndDownloadOtaUpdate` всегда резолвится (boolean: `false` при ошибке check/download, чтобы хук мог перевзвести resume-проверку).
- **Нюанс API:** `checkForUpdateAsync` только проверяет манифест и не скачивает, поэтому путь «есть обновление» затем вызывает `fetchUpdateAsync`, и экспо-модуль сам делает второй запрос манифеста для загрузки (API «скачать уже проверенный манифест» нет).
- `ON_LOAD` холодного старта в `ota.config.ts` не менялся (страховка).

Покрытие: чистый гейт `src/shared/model/updateOtaForegroundCheck.test.ts` (foreground и background триггеры, включая играющий плеер в фоне); single-flight проверки и загрузка/ошибки в `src/shared/model/updateOtaStatus.test.ts`; хук `src/features/app-update/lib/useOtaForegroundCheck/index.native.test.tsx` (первый resume, игнор холодного старта, background-переход со скачиванием без reload, играющий плеер не пропускает фон, троттлинг, busy-состояния, проглоченная ошибка, периодический таймер и его сброс на background); интегрирующий сценарий «бандл стал pending после старта → авто-применение» — в `src/features/app-update/lib/useOtaAutoApply/index.native.test.tsx` (включая ожидание foreground).

### Релизные режимы (release.yml)

`.forgejo/workflows/release.yml` определяет режим в job `changes` (полная история: `fetch-depth: 0` + теги) по диффу `PREV..$GITHUB_REF_NAME`, где `PREV` — предыдущий тег, который выбирает `scripts/ci/latest-release-tag.sh` (наивысшая версия через `--sort=-v:refname`; по дате тегера нельзя: массовое перетегирование тегов для зеркал даёт совпадающие даты и ломает порядок). Если предыдущего тега нет — режим `native` (сборка APK, самый безопасный дефолт). Тот же детект выполняет `bump-version` локально (двухреферный режим `<последний тег> HEAD`), поэтому режим, выбранный при бампе, совпадает с режимом пайплайна.

| Режим     | Когда                                                                                                                                                                                             | Что делает пайплайн                                                                                                                                                                                                                                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `native`  | дифф затронул `android/`, `ios/`, `plugins/`, `modules/`, `patches/`, `yarn.lock`, `app.config.ts`, `ota.config.ts` (+ содержательная правка `build.gradle`/`*.pbxproj`) или предыдущего тега нет | job `build-remote` (сборка APK на GitHub-hosted, локальный fallback при недоступности) → job `android-package` (digest-гейт `expectedSha256`, keystore-гейт: подпись удалённого APK или локальная сборка, ZIP + `SHA256SUMS.txt` в артефакт `release-assets`) → job `publish-release` (ассеты в Forgejo-релиз, зеркала GitHub и Codeberg); web ждёт успешной подписи |
| `js-only` | нативных путей в диффе нет                                                                                                                                                                        | job `ota`: публикация бандла в xprem; **Forgejo-релиз не создаётся вообще** (тег есть, релиз-объекта нет)                                                                                                                                                                                                                                                            |
| `web`     | всегда, независимо от режима                                                                                                                                                                      | job `web-package`: локальный экспорт PWA на Forgejo и деплой на VPS; web-zip в релиз — только в `native` (в `js-only` релиза нет)                                                                                                                                                                                                                                    |

**Forgejo-релиз создаётся только в `native`** (job `create-release`, он же гейт по CI и версиям). Смысл релиза — «на лендинге появился новый APK»: новые пользователи всегда скачивают последний APK и на первом запуске молча догоняют актуальный JS-бандл по OTA. В `js-only` релиз-объект не нужен: тег остаётся в git (его создаёт `bump-version`), а обновление уже установленных сборок приезжает по OTA.

**Зеркала GitHub и Codeberg — только в `native`**: они зеркалируют APK-ассеты (в `js-only` релиза нет, зеркалировать нечего; клиентская цепочка источников останавливается на Forgejo — см. «Проверка версии»).

**Публикация отделена от сборки.** Job `build-remote` (только native; js-only тег GitHub не трогает) заранее готовит APK на GitHub-hosted раннерах (с локальным fallback). Job `android-package` только собирает/подписывает APK и складывает ZIP + `SHA256SUMS.txt` в артефакт `release-assets` (retention 30 дней); job `publish-release` (`needs: [create-release, android-package]`) скачивает артефакт, прикладывает ассеты к Forgejo-релизу и зеркалирует релиз в GitHub и Codeberg. Упавшую публикацию или зеркало можно перезапустить (re-run failed jobs) без пересборки APK, пока артефакт не истёк.

**Повторная публикация идемпотентна.** Forgejo-загрузка пропускает уже прикреплённые ассеты (`::warning::<name> already attached to the release — skipping`), GitHub-шаг трактует 422 как «уже есть», Codeberg-шаг загружает только отсутствующие — re-run `publish-release` / `web-package` не плодит дубликаты zip и `SHA256SUMS.txt`. Дедупликация в Codeberg-шаге работает в обеих ветках: если `GET /releases/tags/{tag}` вернул `404`, хотя релиз и его ассеты живы (плановое git-зеркало может переставить тег между прогонами, и Forgejo теряет связь релиз↔тег), `POST /releases` возвращает тот же релиз, и шаг читает его ассеты по id и пропускает уже прикреплённые имена вместо повторной заливки zip и `SHA256SUMS.txt`.

**Артефактная передача Forgejo↔GitHub держится на v3 artifact-actions.** `actions/upload-artifact` и `actions/download-artifact` на Forgejo-стороне `release.yml` остаются на мажоре v3 (загрузка `release-assets`, скачивание `unsigned-apk`): v4+ перешли на GitHub Results API, которого нет в Forgejo, и падают с `GHESNotSupportedError`. Симптом — job `android-package` краснеет на шаге загрузки, `publish-release` пропускается, и остаётся созданный, но пустой релиз-объект без APK (zip и `SHA256SUMS.txt` до него не доезжают). Web-артефакт больше не скачивается с GitHub: `dist/` собирается на Forgejo, поэтому web-путь v3-artifact-actions больше не использует. Поднимать эти action'ы выше v3 нельзя, пока Forgejo не реализует Results API.

**Web релизится всегда, но native-тег — после подписи.** Job `web-package` зависит от `changes` и `android-package`: на native-теге `if` требует `android-package.result == 'success'` (жёсткий провал dispatch, из-за которого android пропущен, тоже блокирует web), на js-only android пропущен по native-гейту — поэтому PWA выходит на каждом теге. В `native` образ (включая мутабельный `web:latest`), деплой VPS и web-zip выполняются только после успешной подписи APK: провал `android-package` не оставляет опубликованный образ, деплой и ассет. В `js-only` `android-package` пропущен, и web выходит как раньше. Web-zip прикрепляется к релизу только в `native`; в `js-only` деплой на VPS выполняется без сборки zip.

### Публикация OTA (job `ota` → eoas)

**Кэши** (job `ota` в `release.yml` и ручной `ota-publish.yml`): зависимости yarn (по `yarn.lock`), CLI `eoas` (`~/.npm/_npx`, ключ по `.eoas-version` — `npx --yes` не качает его заново) и трансформы Metro (`os.tmpdir()/metro-cache`, ключ `metro-<хеш yarn.lock+babel/metro-конфигов>-<sha>` с восстановлением последнего снимка по префиксу — кэш адресуется по содержимому, устаревшие записи безвредны; экспорт бандла становится инкрементальным).

Job `ota` запускается только в `js-only` режиме (`if: needs.changes.outputs.native == 'false'`):

- шаг требует **все** четыре OTA-переменные (см. «Окружение OTA») и секрет `XPREM_EOO_TOKEN`; если хотя бы одна из них пуста, шаг печатает `::warning::` с именами отсутствующих и выходит с `exit 0` — пайплайн остаётся зелёным без настройки. Причина строгого гейта: `eoas publish` выполняет `expo export`, который вычисляет `app.config.ts`; без переменных экспортированный бандл получил бы `updates.enabled: false` и ничего бы не доставил;
- иначе: `yarn install --frozen-lockfile`, затем `eoas publish --branch "$EXPO_PUBLIC_XPREM_BRANCH_NAME" --platform android --nonInteractive` (CLI `eoas` из npm, версия держится **синхронно с версией сервера xprem**; токен — в `EOO_TOKEN`). Пин версии — единый файл `.eoas-version` в корне репозитория, его читают оба workflow'а, а Renovate поднимает его автоматически (custom manager с datasource `npm`). Ветка берётся из `EXPO_PUBLIC_XPREM_BRANCH_NAME` — та же переменная, что встроена в APK заголовком `xprem-branch`, поэтому публикация и клиент не расходятся;
- `yarn install` выполняется внутри самого шага: job `ota` не наследует установку из `android-package` (джобы не делят шаги);
- любая ошибка публикации — `::warning::`, джоба продолжается. В `js-only` режиме провал означает, что релиз не доставлен ничем (релиз-объекта нет, OTA — единственный канал) — строка `⚠️ failed` в summary требует ручного разбора и перезапуска. `EAS_NO_VCS=1` задан постоянно: `eoas` в неинтерактивном режиме иначе отказывается публиковать из грязного дерева;
- бандл экспортируется с теми же `EXPO_PUBLIC_*` переменными, что и APK, иначе OTA-бандл указывал бы на неверные хосты.

**Ручная публикация без релиза.** Отдельный workflow `.forgejo/workflows/ota-publish.yml` («Publish OTA update (manual)») — хотфикс без тега: публикует бандл в xprem **и** деплоит новую web-версию на VPS, но не создаёт Forgejo-релиз и не собирает APK. Forgejo → Actions → Run workflow → выбрать ветку. Порядок шагов: сначала OTA (хотфикс доходит до установленных сборок), затем web-деплой; провал OTA — `::warning::` и не блокирует деплой. Каждый шаг дописывает свою строку в job summary (конфиг OTA, публикация, web export/deploy), финальный вердикт — `🎉` при полном успехе, `⚠️` при пропусках или некритичном провале OTA, `❌` при провале web-пути или блокировке проверки js-only; отсутствие строки означает, что шаг не запускался. Обычные js-only релизы делают то же автоматически через `release.yml`.

Перед публикацией ручной прогон сам проверяет, что выбранная ветка действительно js-only: если с последнего тега изменились нативные пути или `RUNTIME_VERSION` разошёлся с тегом, workflow падает с требованием полноценного релиза (`yarn bump-version` + тег), а не OTA. Логика детекции единая — `scripts/ci/detect-native-changes.sh`, её используют и `release.yml`, и `ota-publish.yml`, поэтому автоматическая и ручная проверки не расходятся.

`.forgejo/workflows/web-publish.yml` («Publish web (manual)») — web-only публикация без OTA-бандла: тот же web-путь (экспорт через `./actions/release-web`, образ, `vps-deploy-web.sh`), но без шагов OTA и без js-only-гейта (web-бандл независим от нативного рантайма); использовать, когда хотфикс касается только PWA либо установленным сборкам обновление не требуется.

**Ручная очистка OTA-хранилища.** Отдельный workflow `.forgejo/workflows/xprem-cleanup.yml` («Purge outdated OTA storage (xprem)») — ручной (`workflow_dispatch`) purge устаревших данных на xprem. Запускать сразу после **нативного** релиза (всё, что опубликовано под прежним `runtimeVersion`, — мёртвый груз для установленных сборок) и только когда `du -sh /slovo/xprem/data` на VPS показывает реальный рост: у xprem v3.2.6 нет retention-политики и удаления по update/`runtimeVersion` (upstream #284/#263), единственная гранулярность — ветка. Поэтому workflow удаляет канал и ветку `EXPO_PUBLIC_XPREM_BRANCH_NAME`, сразу пересоздаёт их и **перепубликовывает текущий бандл** (`eoas publish`): устаревшее удалено, актуальное осталось. Ассеты, которые сервер ещё хранит, повторно не заливаются — xprem дедуплицирует их по ledger `blobs`.

Входы: `confirm` — строка, должна быть ровно `purge`, иначе прогон завершается предупреждением и ничего не трогает; `deep` (boolean, по умолчанию `false`) — дополнительно стереть content-addressed пул `cas/` и ledger `blobs` на VPS по SSH (операция, не поддерживаемая xprem; требует секретов `VPS_HOST`, `VPS_SSH_PRIVATE_KEY`, `VPS_SSH_KNOWN_HOSTS` (закреплённый ключ хоста, см. [web.md](./web.md)) и опционально `VPS_SSH_USER`). Перед удалением workflow жёстко проверяет, что HEAD js-only относительно последнего тега и `RUNTIME_VERSION` не разошёлся (тот же `scripts/ci/detect-native-changes.sh`); без тегов прогон тоже блокируется. Новые секреты Forgejo (`Settings → Actions → Secrets`): `XPREM_ADMIN_EMAIL` и `XPREM_ADMIN_PASSWORD` — учётка дашборда xprem (publish-ключ `XPREM_EOO_TOKEN` на delete-роутах получает `403`). Недостающая конфигурация — `::warning::` и `exit 0`, пайплайн остаётся зелёным; серверные ошибки тоже не роняют прогон, а собираются в summary с вердиктом `🎉` / `⚠️` / `❌`. Подробный runbook — `configuring-playbook-xprem.md` в репозитории плейбука.

Сервер сверяет `runtimeVersion` манифеста с запрошенным устройством и публикует манифест с `extra.expoClient.version` (версия из `app.config.ts`/`package.json` на момент публикации) — именно её читает клиентский гейт.

### Окружение OTA: четыре переменные, all-or-nothing

`ota.config.ts` (импортируется в `app.config.ts` как `OTA_CONFIG`) читает **только** переменные окружения — конкретных URL, app id, канала и ветки в коде нет:

| Переменная                       | Значение                                                                                  |
| -------------------------------- | ----------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_OTA_URL`            | полный URL манифеста xprem (включая `/manifest`); `expo-updates` запрашивает его как есть |
| `EXPO_PUBLIC_XPREM_APP_ID`       | идентификатор приложения из дашборда xprem                                                |
| `EXPO_PUBLIC_XPREM_CHANNEL_NAME` | канал xprem, из которого клиент запрашивает манифесты                                     |
| `EXPO_PUBLIC_XPREM_BRANCH_NAME`  | ветка xprem, в которую публикует `eoas publish` в CI                                      |

> **`EXPO_PUBLIC_OTA_URL` — полный URL манифеста.** `expo-updates` запрашивает `updates.url` как есть и ничего не добавляет: с голым хостом приложение дёргает `/` и получает 404 от xprem. Значение обязано оканчиваться на `/manifest` (`https://ota.slovo-propovedi.ru/manifest`).

> **Известное ограничение: env вне репозитория не видны детекции релизного режима.** Значения env, влияющие на запекаемую сборку (URL и т.п.), лежат вне репо, поэтому `scripts/ci/detect-native-changes.sh` (и `bump-version`) их не видит: пайплайн посчитает такой релиз `js-only`, OTA-бандл уйдёт на сборки со старым запечённым значением, а APK не соберётся. При ручном изменении такого значения пометьте релиз нативным — поднимите `RUNTIME_VERSION` в `ota.config.ts` и **закоммитьте** это **перед** `yarn bump-version` (незакоммиченную правку `ota.config.ts` скрипт отвергнет).

**Контракт all-or-nothing.** Если все четыре непустые — в конфиг попадает полный блок `updates` (url, `requestHeaders`, `checkAutomatically: 'ON_LOAD'`, `fallbackToCacheTimeout: 0`, а при наличии сертификата — код-подпись). Если хотя бы одна пуста — `updates: { enabled: false }`, то есть OTA для этой сборки **полностью выключен**. Это намеренно: сборка без deployment-окружения (F-Droid buildbot в будущем, произвольная локальная сборка) не должна тянуть бандлы из чужого канала поставки — свойство, которое делает такие сборки безопасными по умолчанию (см. «F-Droid»).

Где живут значения:

- **CI** — Forgejo org/repo `vars` с теми же именами; job `android-package` прокидывает их в сборку APK/подпись, job `ota` — в `eoas publish` (`.forgejo/workflows/release.yml`). Это не секреты (URL, app id, канал, ветка); при желании их можно перенести в `secrets.` без изменения кода.
- **Локально** — `.env` (скопировать `.env.example`); без него локальная сборка получит `updates.enabled: false`.

`runtimeVersion` при этом остаётся **литералом** в `ota.config.ts`: это версионирование (гейт совместимости), а не deployment-конфиг, поэтому он сознательно не вынесен в env (см. «runtimeVersion — фиксированный литерал»).

Заголовки запросов (`updates.requestHeaders`) уходят с каждым запросом манифеста/ассетов: `expo-app-id`, `expo-channel-name`, `xprem-branch` — все три значения берутся из соответствующих `EXPO_PUBLIC_XPREM_*`.

Включение пакета — нативная правка: `android/` перегенерируется (`expo prebuild --platform android --clean`), потому что meta-data `expo.modules.updates.*` (url, runtime version, request headers, код-подпись) в закоммиченном манифесте появляется только после prebuild с заданными переменными, и выпускается новый APK. Без prebuild локальные сборки запускаются без OTA (meta-data нет), OTA-бандлы им не доставляются.

### Bootstrap: переменные, сертификат, токен

Порядок включения OTA:

1. Задать в Forgejo org/repo `vars` четыре переменные: `EXPO_PUBLIC_OTA_URL`, `EXPO_PUBLIC_XPREM_APP_ID` (значение из дашборда xprem), `EXPO_PUBLIC_XPREM_CHANNEL_NAME`, `EXPO_PUBLIC_XPREM_BRANCH_NAME`.
2. Положить `certs/xprem-certificate.pem` — код-подпись включается **автоматически**: если файл сертификата есть, в блок `updates` добавляются `codeSigningCertificate` и `codeSigningMetadata` (`rsa-v1_5-sha256`, `keyid: main`), иначе блок не эмитится и обновления принимаются без подписи. После появления сертификата нужен новый prebuild (meta-data попадает в манифест) и новое APK.
3. Создать секрет `XPREM_EOO_TOKEN` для публикации.

Плейбук сервера — `configuring-playbook-xprem.md`.

### OTA-aware гейт диалога APK

`src/shared/model/updateOtaGate.ts` (внутренний модуль слайса, из барреля не экспортируется):

- `getRunningManifestVersion(manifest)` → `string | null` — `extra.expoClient.version` запущенного манифеста; отсутствие `extra`, `expoClient` или нестроковое значение трактуются как «версии нет»;
- `resolveEffectiveAppVersion({ appVersion, isEmbeddedLaunch, manifestVersion })` → `string` — при встроенном запуске версия из APK, при OTA-запуске версия из манифеста с фолбэком на версию APK;
- `isReleaseNewerThanRunning(releaseVersion, runningVersion)` → `boolean` — тот же `compareVersions`, но относительно **фактически запущенного** кода;
- `decideUpdatePrompt({ hasInstallableAsset, releaseIsNewer, otaAvailable })` → `boolean` — показывать ли диалог APK.

**Правило подавления диалога:** APK-диалог показывается, только если для текущего runtimeVersion **нет** OTA-пути. Когда релиз новее, `checkForUpdateAction` дополнительно спрашивает `Updates.checkForUpdateAsync()` (тот же лениво импортированный `expo-updates`, внутри своего `try/catch`): `isAvailable === true` → пропускаются **и диалог, и push-уведомление** — бандл применится молча на следующем холодном старте, после чего запущенная версия совпадёт с релизом и гейт замолчит. Любое исключение из `checkForUpdateAsync` трактуется как `otaAvailable = false` (fail open — диалог остаётся безопасным фолбэком). Запрос выполняется только на редком пути «релиз новее»; собственный запрос манифеста от `checkForUpdateAsync` приемлем — `expo-updates` и так проверяет манифест при загрузке. Проверка идёт через общий single-flight (`isOtaUpdateAvailable` в `src/shared/model/updateOtaStatus.ts`): если в этот момент уже идёт foreground-проверка OTA, оба пути ждут один и тот же ответ `checkForUpdateAsync`.

**Диалог только при наличии устанавливаемого ассета:** если в релизе нет архива своей платформы (`zipDownloadUrl == null`, например TV-релиз без `slovo-propovedi-tv-v$V.zip`), диалог и push-уведомление не показываются — устанавливать нечего, а подтверждение открывало бы лишь страницу релиза (на TV браузера обычно нет). Правило платформенно-нейтральное: отсутствие телефонного архива глушит диалог так же.

`checkForUpdateAction` (`src/shared/model/update.ts`) сравнивает релиз с эффективной версией, поэтому после тихого OTA диалог и push-уведомление не появляются, если исправление уже приехало бандлом. Чтение состояния `expo-updates` вынесено во внутренний `src/shared/model/updateOtaStatus.ts`; модуль импортируется **динамически внутри нативной ветки** (после ранних выходов для web/офлайна) — web-сборка его не загружает; ошибка импорта (Expo Go, web) откатывает гейт к `APP_VERSION`.

### F-Droid

Сборки F-Droid подписываются ключом F-Droid и поставляются своим клиентом — OTA-канал для них неприменим. Публикация F-Droid пока в планах; когда канал появится, такие сборки должны собираться **без** четырёх `EXPO_PUBLIC_*` OTA-переменных — тогда all-or-nothing конфиг автоматически даёт `updates: { enabled: false }`, и сборка не тянет бандлы из чужого канала. Проверить это на реальном buildbot — запись в [`debt.md`](../debt.md).

## Проверка версии

`checkForUpdateAction` — `src/shared/model/update.ts`:

- выходит, если `Platform.OS === 'web'` — веб-версия обновляется сама через Service Worker; применение новой версии — через модалку подтверждения (features/web-update, см. [web.md](./web.md) → PWA), диалог «скачать APK» там не имеет смысла;
- выходит, если `!ctx.get(isOnlineAtom)`;
- получает последний релиз через `fetchLatestRelease()`; если нет — выходит;
- сравнивает `compareVersions(release.version, <эффективная версия>)` через `isReleaseNewerThanRunning` — эффективная версия учитывает запущенный OTA-бандл (см. «OTA-aware гейт диалога APK»);
- если релиз новее — спрашивает OTA (`checkForUpdateAsync`): при `isAvailable === true` выходит без уведомления и диалога (бандл приедет сам); при `zipDownloadUrl == null` (нет архива своей платформы) тоже выходит; иначе планирует уведомление и открывает диалог обновления.

`src/shared/lib/version-check/`:

- `fetchLatestRelease.ts` — цепочка источников **Forgejo → Codeberg → GitHub**: `<ENV.repositoryUrl>/api/v1/repos/<ENV.repositoryOwner>/<ENV.mobileRepositoryName>/releases/latest`, при провале — то же на `<ENV.mirrorCodebergUrl>` с `<ENV.mirrorCodebergOrg>`, при провале — `api.github.com/repos/<ENV.mirrorGithubOrg>/<ENV.mobileRepositoryName>/...`. Адреса собирает `src/shared/config/repository.ts` (`LATEST_RELEASE_API_URLS`) из переменных `EXPO_PUBLIC_*`, вшиваемых при сборке и проверенных в `env.ts` — первичный Forgejo раннер берёт из контекста (`github.server_url` → `_URL`, `github.repository_owner` → `_OWNER`), зеркала — из переменных организации: хост — голый `https`-origin, организация и имя — slug, сборка без значения падает. Сейчас это `git.lightnode.ru` / `codeberg.org` с `Slovo_Propovedi` и GitHub с `Slovo-Propovedi`. Отбрасывает prerelease и теги с дефисом; извлекает APK-ассет своей платформы (телефон — `slovo-propovedi-v<версия>.zip`, Android TV — `slovo-propovedi-tv-v<версия>.zip`, см. «Выбор ассета: телефон и TV») и ассет `SHA256SUMS.txt` (точное имя, регистронезависимо).
- `isApkZipAssetName.ts` — якорные matcher'ы имён архивов: `isApkZipAssetName` — телефонный (`^slovo-propovedi-v[0-9][^/]*\.zip$`), `isTvZipAssetName` — TV (`^slovo-propovedi-tv-v[0-9][^/]*\.zip$`); оба отсекают веб-экспорт `slovo-propovedi-web-v<версия>.zip` и чужое семейство (как в landing-скрипте).
- `compareVersions.ts` — сем-вер сравнение (`a`/`b` → `-1 | 0 | 1`).
- `types.ts` — `LatestReleaseInfo` (`version`, `htmlUrl`, `zipDownloadUrl`, `sha256SumsDownloadUrl`, `body`, ...).

Ссылки «Открыть в браузере» (диалог обновления, push-уведомление, экран «Поделиться») ведут на страницу релиза того источника, который ответил на проверку версии (`release.htmlUrl`): обычно это git.lightnode.ru, а страницы codeberg/github открываются только если ответил соответствующий fallback-источник. Цепочка источников и скачивания остаётся **Forgejo → Codeberg → GitHub**; URL самих ZIP/sums также берутся из ответившего источника.

### Валидация ответа релиза

`fetchLatestRelease` валидирует ответ Zod-схемами (`rawReleaseSchema`, `releaseAssetSchema`) и `parseRelease`:

- отклоняет `prerelease === true`;
- отклоняет теги, содержащие `-` (например, `v0.4.0-rc1`);
- `version` берётся из `tag_name` с отрезанной ведущей `v`;
- `zipDownloadUrl` — URL APK-ассета, имя которого матчится якорным regex **своей платформы** (телефон — `^slovo-propovedi-v[0-9][^/]*\.zip$`, Android TV — `^slovo-propovedi-tv-v[0-9][^/]*\.zip$`; может быть `null`). В native-режиме релизный пайплайн (`.forgejo/workflows/release.yml`) загружает оба архива, каждый со своим APK внутри: `slovo-propovedi-v<версия>.zip` → `Slovo.Propovedi v<версия>.apk` (`ru.slovopropovedi`) и `slovo-propovedi-tv-v<версия>.zip` → `Slovo.Propovedi TV v<версия>.apk` (`ru.slovopropovedi.tv`). В js-only режиме релиза нет вообще, поэтому `releases/latest` продолжает отдавать предыдущий native-релиз: клиент не видит более новой версии и обновляется по OTA. Если релиз всё же ответил без APK-ассета своей платформы (старые записи, ручные релизы), `zipDownloadUrl` остаётся `null` — клиент это допускает. Веб-экспорт `slovo-propovedi-web-v<версия>.zip` не матчится ни при каких условиях.
- `sha256SumsDownloadUrl` — URL ассета `SHA256SUMS.txt` (точное имя, регистронезависимо; может быть `null`/отсутствовать у старых релизов). Используется для проверки целостности скачанного ZIP.
- Сетевые ошибки логируются (`console.warn`) и не прерывают `checkForUpdateAction`.

### Выбор ассета: телефон и TV

Платформа определяется один раз за проверку (`isTVPlatform()` — `Boolean(Platform.isTV)`; react-native-web не определяет `isTV`, там это `false`), и `parseRelease` получает флаг параметром. Переключение строгое, **без фолбэка в обе стороны**: на TV выбирается `assets.find(isTvZipAssetName)`, на остальных платформах — `assets.find(isApkZipAssetName)`. Причина: телефон и TV — разные приложения (`ru.slovopropovedi` и `ru.slovopropovedi.tv`), поэтому установка чужого APK не обновит приложение, а поставит рядом второе. Релиз без архива своей платформы для этой сборки означает «обновления нет» (`zipDownloadUrl: null`) — телефон не возьмёт TV-архив, даже если тот единственный, и наоборот.

Флаг читается внутри `fetchLatestRelease`, поэтому ветку наследуют все потребители: `checkForUpdateAction` (диалог и push-уведомление), `downloadUpdateZipWithFallback` (повторная проверка при сбое загрузки берёт тот же архив своей платформы) и экран «Поделиться» (там от релиза нужны только `version`/`htmlUrl` — выбор ассета на него не влияет). Сумма-строка для проверки целостности выводится из имени файла в URL (`checksumVerification.ts`), у TV-архива своя строка в `SHA256SUMS.txt`.

Путь «ассета нет» установку не запускает: `getStartDecision` открывает страницу релиза в браузере (как и раньше для релизов без APK-ассета), `updateInstallFallback` при повторной проверке получает тот же `null` и пробрасывает исходную ошибку загрузки. Диалог и push-уведомление о более новом релизе в этом случае не показываются — см. «Диалог только при наличии устанавливаемого ассета».

### Подпись и контроль целостности релиза (CI)

`.forgejo/workflows/release.yml`, job `android-package` (сборка/подпись) и job `publish-release` (публикация):

- шаг **«Verify unsigned APK digests»** (job `android-package` → `actions/sign-android`) — обязательные `expectedSha256` + `expectedTvSha256` (digests `GH_UNSIGNED_APK_SHA256`/`GH_UNSIGNED_TV_APK_SHA256` из dispatch'а): пересчитывает sha256 скачанных APK (телефон и TV) и сверяет оба; пустое/не-64-hex значение или расхождение — отказ. Выполняется до «Restore release keystore», поэтому при подмене артефакта секреты не касаются диска.
- шаг **«Restore release keystore»** — жёсткий гейт: если секрет `ANDROID_KEYSTORE_BASE64` не задан, джоба падает (`::error::ANDROID_KEYSTORE_BASE64 is not configured — refusing to publish a debug-signed release`), а не публикует debug-подписанный APK. Debug-подпись ломает in-app обновление (`INSTALL_FAILED_UPDATE_INCOMPATIBLE`), поэтому релиз без release-keystore недопустим.
- шаг **«Rename and zip APK»** собирает ДВА ZIP (`slovo-propovedi-v<версия>.zip` для телефона, `slovo-propovedi-tv-v<версия>.zip` для TV — по одному APK внутри) и генерирует `SHA256SUMS.txt` (`sha256sum` → строка `<hex>  <zip-filename>` на каждый ZIP).
- шаг **«Upload APK to the Forgejo Release»** (job `publish-release`) прикладывает к релизу оба ZIP и `SHA256SUMS.txt`; те же ассеты зеркалируются в GitHub и Codeberg (см. ниже).

**Контракт релиза:** любой релиз, который клиент может установить, обязан содержать `SHA256SUMS.txt` с digest'ом ZIP-ассета. Клиент проверяет его до распаковки и установки (см. «Целостность обновления (SHA-256)»); релиз без sums-ассета обновлением не устанавливается (fail-closed).

### Зеркалирование релиза в GitHub (CI)

`.forgejo/workflows/release.yml` после публикации релиза в Forgejo выполняет шаг **«Mirror release to GitHub»** (опциональный): создаёт/обновляет релиз в `Slovo-Propovedi/slovo-propovedi-mobile` и загружает оба ZIP-ассета (телефонный и TV) и `SHA256SUMS.txt` через GitHub REST API v3 (`Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2022-11-28`). Шаг пропускается (`exit 0`), если секрет `MIRROR_GITHUB_TOKEN` не задан — пайплайн остаётся зелёным без конфигурации. Любая ошибка GitHub API — `::warning::`, джоба не падает (релиз Forgejo уже опубликован). HTTP 422 при загрузке ассета (имя уже занято) трактуется как успех.

**Настройка:**

1. В GitHub создать PAT (Personal Access Token) со scope `repo` (для публичного репозитория достаточно `public_repo`) — права на создание релизов и загрузку ассетов.
2. В настройках Forgejo-репозитория (`Settings → Actions → Secrets`) добавить секрет `MIRROR_GITHUB_TOKEN` со значением PAT.
3. Тег `v*` должен быть запушен в GitHub (репозиторий зеркалируется) — если тега ещё нет, создание релиза упадёт с предупреждением, джоба продолжит работу.

### Зеркалирование релиза в Codeberg (CI)

`.forgejo/workflows/release.yml` после GitHub-шага выполняет шаг **«Mirror release to Codeberg»**: пушит `main` и все теги в Codeberg, создаёт релиз и прикладывает оба ZIP-ассета (телефонный и TV) и `SHA256SUMS.txt` к тегу. Секрет `MIRROR_CODEBERG_TOKEN` настраивается в Forgejo-секретах репозитория; без него шаг пропускается (`exit 0`), пайплайн остаётся зелёным. Любая ошибка Codeberg API или git push — `::warning::`, джоба не падает (релиз Forgejo — источник истины).

API base: `https://codeberg.org/api/v1/repos/Slovo_Propovedi/slovo-propovedi-mobile` (Codeberg работает на Forgejo, API совместим с Gitea 1.22). Используемые эндпоинты:

- `GET /releases/tags/{tag}` — проверка существования релиза и dedup: Forgejo **не** отвергает ассеты с повторяющимся именем, поэтому перед загрузкой шаг читает `.assets[]` и загружает только отсутствующие (`slovo-propovedi-v<версия>.zip`, `slovo-propovedi-tv-v<версия>.zip`, `SHA256SUMS.txt`, `slovo-propovedi-web-v<версия>.zip`); если все четыре уже приложены — загрузка пропускается. Та же дедупликация по уже прикреплённым именам выполняется и после создания релиза в ветке `404` — ассеты читаются по id релиза (см. «Лаг git-зеркала»);
- `POST /releases` — создание релиза (тело `{tag_name, name, body}`, **без** `target_commitish`: тег запушен в Codeberg самим шагом непосредственно перед созданием релиза — см. «Лаг git-зеркала» ниже);
- `POST /releases/{id}/assets?name=<filename>` — загрузка ассета сырым телом (`--data-binary`, `Content-Type: application/zip` для ZIP и `text/plain` для sums). Query-параметр `name` в raw-режиме обязателен; `201` — успех, `413` — превышен лимит;
- `GET /releases?limit=50` и `DELETE /releases/{id}/assets/{attachment_id}` — retention-прунинг старых ZIP (см. «Квота и retention» ниже): релизы сортируются по `created_at`, у релизов вне окна удаляется `.zip`-ассет; `204` — успех.

Аутентификация — заголовок `Authorization: token <PAT>` (схема Forgejo, как у шага загрузки в сам Forgejo; **не** `Bearer` из GitHub-шага). Анонимные GET-запросы к Codeberg работают, поэтому клиент использует `releases/latest` как один из источников обновлений (см. ниже).

**Лаг git-зеркала.** Плановое git-зеркало в Codeberg отстаёт от пуша тега: в момент релиза тега (а часто и его коммита) там ещё нет, и ожидание синхронизации раз за разом падало по таймауту (`tag not mirrored`). Поэтому шаг больше не ждёт зеркало, а пушит refs сам. В ветке «релиза ещё нет» (`404` на `releases/tags/{tag}`) он:

1. добавляет remote `codeberg` на `https://codeberg.org/Slovo_Propovedi/slovo-propovedi-mobile.git` — **без** креденшелов в URL (токен не попадает в эхо-URL git и логи);
2. выполняет `git push codeberg +refs/remotes/origin/main:refs/heads/main +refs/tags/*:refs/tags/*` — `main` и **все** теги, с force (репозиторий Codeberg — публичное read-only зеркало, поэтому force — ожидаемая семантика зеркалирования). Токен `MIRROR_CODEBERG_TOKEN` отдаётся inline credential helper'у git (отвечает только на `get` этого одного push'а), а не подставляется в URL;
3. после успешного push'а создаёт релиз **без** `target_commitish` (тег на Codeberg уже точно существует) и загружает ассеты с той же дедупликацией: имена, уже прикреплённые к релизу, пропускаются — ассеты читаются по id релиза, потому что при сломанной связи релиз↔тег `POST /releases` возвращает тот же релиз с прежними ассетами;
4. при неудаче push'а — `::warning::` (проверить права токена, существование репозитория и расхождение истории), строка `⚠️ failed (git push)` в summary, `exit 0` — джоба не падает, релиз Forgejo остаётся источником истины.

С коммита 9f7b52d push защищён от известного сбоя Gitea/Forgejo — HTTP/2-push, которому сервер ответил `504` уже после обработки пакета: шаг форсирует HTTP/1.1, повторяет до 3 раз, а перед объявлением неудачи проверяет тег анонимным `git ls-remote`, поэтому «тег уже приземлился» больше не пропускает создание релиза.

Такой push требует полного чекаута в джобе `publish-release` (`fetch-depth: 0` и `fetch-tags: true` — вся история и все теги). Сам git-зеркал (push-зеркало на Forgejo или pull-зеркало на Codeberg) для публикации больше **не обязателен** — это лишь удобство: история и веб-интерфейс Codeberg обновляются без релиза.

**Квота и retention.** У Codeberg действует мягкая квота на вложения репозитория ~1.5 GiB (релизные ZIP — десятки мегабайт); при исчерпании квоты загрузка вернёт `413`, а шаг деградирует в предупреждение. Чтобы квота не исчерпалась, сразу после зеркалирования шаг **«Prune old Codeberg release assets»** удаляет `.zip`-ассеты у всех релизов, кроме `RELEASE_KEEP_COUNT` самых новых (по умолчанию 10). Каждый релиз несёт ДВА zip (телефон + TV), поэтому 10 релизов — это ~20 ZIP по 60-100MB, т.е. вплотную к мягкой квоте: при `413` снизить `RELEASE_KEEP_COUNT` (значение переопределяется одноимённой переменной репозитория; нечисловое или чрезмерно большое значение (9+ цифр) сбрасывается к 10). Сортировка — по `created_at` (тайбрейкер — `id`), релиз текущего тега (`github.ref_name`) не удаляется даже вне окна. Удаляются только `.zip`: `SHA256SUMS.txt` и тело релиза остаются, поэтому старые страницы релизов остаются консистентными. Любая ошибка прунинга — `::warning::`, джоба не падает; без секрета `MIRROR_CODEBERG_TOKEN` шаг пропускается.

**Настройка:**

1. Создать PAT в Codeberg (`Settings → Applications`) с правами на запись в репозиторий (включая релизы) — им шаг и пушит refs, и создаёт релиз.
2. В настройках Forgejo-репозитория (`Settings → Actions → Secrets`) добавить секрет `MIRROR_CODEBERG_TOKEN` со значением PAT (по аналогии с `MIRROR_GITHUB_TOKEN`).
3. Git-зеркало репозитория в Codeberg (push-зеркало на Forgejo или pull-зеркало на Codeberg) для публикации не требуется: шаг пушит `main` и теги сам. Зеркало можно оставить как удобство — история и веб-интерфейс Codeberg обновляются между релизами.

## Состояние

`src/shared/model/update.ts`:

- `latestVersionAtom` (строка версии);
- `releaseUrlAtom` (URL страницы релиза ответившего источника — `release.htmlUrl`);
- `zipDownloadUrlAtom` (URL скачивания ZIP-ассета с APK, используется самообновлением).

При обнаружении новой версии `checkForUpdateAction` открывает диалог (`updateDialogVisibleAtom = true`) — при каждом запуске приложения, пока доступна новая версия (без гейта «показывать раз на версию»). Диалог открывается **в конце** экшена: сначала устанавливаются атомы версии/URL, затем выполняется необязательная секция push-уведомления (запрос разрешений через `requestPermissions()` и планирование), и только потом — `updateDialogVisibleAtom = true`. Такой порядок нужен, чтобы системный промпт разрешений не появлялся поверх модалки обновления.

`src/shared/model/updateInstall.ts` — состояние процесса самообновления (общее для диалога и push-уведомления):

- `updateStateAtom` (`UpdateState`): `'idle' | 'downloading' | 'extracting' | 'installing' | 'permission' | 'error'` — этап самообновления;
- `updateProgressAtom` (number 0–100): процент загрузки ZIP;
- `updateErrorAtom` (`null | string`): текст ошибки для диалога (всегда человекочитаемый);
- `updateErrorKindAtom` (`null | UpdateErrorKind`): структурный тип ошибки (`download`, `extract`, `offline`, `install-*`, `install-generic`, `unknown`) — см. «Классификация ошибок обновления»;
- `updateDialogVisibleAtom` (boolean): видимость диалога обновления;
- `startUpdateAction` — запуск самообновления (см. ниже);
- `resumeUpdateAfterPermissionAction` — продолжение после возврата из настроек разрешения (см. ниже);
- `resetUpdateAction` — сброс состояния и скрытие диалога.

Файл разбит на `updateInstall.ts` (типы, атомы, чистые хелперы `isBusyUpdateState`/`decidePermissionResume`) и `updateInstallFlow.ts` (экшены и поток).

Проверка запускается в `app/_RootLayout.tsx` после `InteractionManager.runAfterInteractions`.

## UI

`UpdateDialogRoot` (`src/widgets/update-status/ui/UpdateDialogRoot.tsx`) — контейнер без пропсов, рендерится в `app/_RootLayout.tsx` рядом с `NetworkBanner` / `ServerErrorToast` / `GlobalErrorDialog`. Подписан на `updateDialogVisibleAtom` и рендерит `UpdateDialog`; закрытие диалога сбрасывает атом в `false`.

### UpdateDialog

`src/widgets/update-status/ui/UpdateDialog.tsx` — модальный диалог самообновления (RN `Modal`, fade). Состояния определяются `updateState` из хука `useUpdateInstall` (`features/app-update`):

| Состояние     | Заголовок              | Содержимое                                                                                                              |
| ------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `idle`        | «Доступно обновление»  | версия из `latestVersionAtom`, кнопки «Обновить» / «Не обновлять», ссылка «Все версии обновлений»                       |
| `downloading` | «Обновление»           | прогресс-бар + «Загрузка... N%»                                                                                         |
| `extracting`  | «Обновление»           | «Распаковка...»                                                                                                         |
| `installing`  | «Обновление»           | «Запуск установки...»                                                                                                   |
| `permission`  | «Требуется разрешение» | объяснение + кнопки «Открыть настройки» / «Не сейчас»                                                                   |
| `error`       | «Ошибка обновления»    | текст ошибки, кнопки «Повторить» / «Открыть в браузере» / «Закрыть» (порядок и акцент зависят от `updateErrorKindAtom`) |

- «Обновить» → `startUpdate()`; во время загрузки закрытие диалога заблокировано (`onRequestClose` — no-op).
- Закрытие («Не обновлять», «Закрыть», «Не сейчас», back) вызывает `onClose` и `reset()`; диалог остаётся смонтированным и на время fade рендерит последнее показанное состояние (снимок `DialogSnapshot`), поэтому текст не пропадает во время анимации закрытия.
- Ссылки открывают `releaseUrlAtom` (страница релиза ответившего источника) через `openReleaseUrl` (`lib/openReleaseUrl.ts`) с защитой: только `https://`.

Составные части: `UpdateDialogConfirm.tsx`, `UpdateDialogProgress.tsx`, `UpdateDialogPermission.tsx`, `UpdateDialogError.tsx`, общие стили — `updateDialogStyles.ts`. Кнопки переиспользуют `shared/ui/confirm-dialog/ConfirmDialogButton`.

### Подсказка установки APK на Android-web

`features/apk-suggest` (`ApkSuggestModal` в `app/_RootLayout.tsx` рядом с `WebUpdateModal`) — на web-версии сразу предлагает нативное приложение посетителям с Android.

- **Гейт:** `Platform.OS === 'web'` и Android-UA (`navigator.userAgent` матчится `/android/i`). TV определяется тем же эвристическим регэкспом, что и на лендинге (`/\b(TV|AFT\w*\d|Bravia|Chromecast|Google\s?TV)\b/i`), но только после проверки Android. На desktop, iOS и нативных платформах хук не делает ни одного асинхронного вызова, и модалка не рендерится. UA передаётся в чистые хелперы `lib/platform.ts` параметром — тесты не трогают глобальный `navigator`.
- **Момент показа:** сразу при монтировании, без искусственной задержки; единственное чтение перед показом — ключ подавления. Поэтому переход по общей ссылке на плейлист открывает веб-плейлист, поверх которого сразу появляется закрываемая модалка.
- **Стек:** подсказка не открывается, пока видима SW-модалка обновления: `WebUpdateModal` публикует свою видимость в `webUpdateModalVisibleAtom` (`shared/model`), а подсказка подписана на него.
- **Модалка:** стандартный `ConfirmDialog` (`shared/ui/confirm-dialog`) — в него добавлен необязательный `children`-слот между сообщением и кнопками; в слоте — общий `CheckboxField`. Тексты: заголовок «Установить приложение?», сообщение «Вы открыли веб-версию на Android. Установите приложение — плейлисты и плеер будут под рукой.», чекбокс «Больше не показывать», кнопки «Установить» / «Закрыть».
- **Подавление:** чекбокс по умолчанию снят. «Закрыть» без него показывает модалку в следующий визит; с ним — пишет `apk_suggest_dismissed` (`shared/model/apkSuggest.ts`, на web AsyncStorage поверх IndexedDB) и больше не показывает. «Установить» с отмеченным чекбоксом тоже подавляет. Ключ входит в резервную копию (`settings.apkSuggestDismissed`, см. [settings-backup.md](./settings-backup.md)).
- **«Установить»:** плейн-GET `<landingUrl>/apk/latest.json` (`landingUrl` выводится из `EXPO_PUBLIC_LANDING_HOSTNAME` в `shared/config/env.ts`) без заголовка `cache: no-store` — сервер сам отдаёт `Cache-Control: no-cache`, а лишний заголовок вызвал бы CORS-preflight. Ответ валидируется Zod-схемой, зеркалящей цепочку доверия лендинга (`parseRelease`/`parseTvArtifact`): обязательные `version`, `filename` (`^[\w.-]+\.apk$`), `size`, `sha256`, опциональный `tv` с тем же набором; `downloadUrl` принимается только как `/apk/<file>.apk`, иначе выводится из имени файла. Затем — переход на абсолютный `<landingUrl><downloadUrl>`: nginx отдаёт APK с `Content-Disposition: attachment`, страница остаётся на месте.
- **Матрица артефактов:** Android TV и `tv` в latest.json → TV-APK; TV без `tv`-поля и все телефоны → телефонный APK — как CTA лендинга, без обратного фолбэка TV↔телефон.
- **Сбой:** если fetch или разбор упал, «Установить» открывает корень лендинга — его CTA сам выберет артефакт по платформе; кнопка никогда не «мёртвая».

> **CSP:** боевой web-хост мобильного должен разрешать `connect-src` на хост лендинга. Текущий `nginx.conf` мобильного использует `connect-src 'self' https: blob:`, поэтому запрос проходит; если политику сузят до явного списка хостов, fetch упадёт и сработает фолбэк на корень лендинга.

## Самообновление (in-app)

Полный поток: **диалог подтверждения → скачивание ZIP → распаковка APK → проверка разрешения → установка через `PackageInstaller`**. Работает только на Android; на iOS и при ошибках — фолбэк на открытие страницы релизов в браузере.

> **F-Droid:** сборки F-Droid подписываются собственным ключом F-Droid, поэтому самообновление в них не сработает — подпись установленной версии не совпадёт с подписью APK из релиза (`INSTALL_FAILED_UPDATE_INCOMPATIBLE`). Обновление таких сборок — через клиент F-Droid.

### Фича app-update

`src/features/app-update/lib/useUpdateInstall.ts` — хук `useUpdateInstall()`, тонкая обёртка над общим состоянием из `shared/model/updateInstall.ts`. Публичный API хука: `{ error, errorKind, progress, reset, startUpdate, updateState }`. Атомы и логика переехали в `shared/model`, чтобы и `features/update-notification` (обработчик push), и `widgets/update-status` (диалог) могли их использовать без нарушения FSD (импорт features → features запрещён).

Хук также подписывается на `AppState` (`change` → `active`, debounce 500 мс) и вызывает `resumeUpdateAfterPermissionAction` — это продолжает установку, когда пользователь вернулся из системных настроек разрешения.

Логика `startUpdateAction` (guard-клаузы по порядку):

1. уже идёт загрузка/распаковка/установка (`isBusyUpdateState`) → повторно показать диалог с текущим прогрессом и выйти (защита от повторного входа при повторном тапе по кнопке уведомления);
2. платформа не Android (iOS) → открыть страницу релизов в браузере;
3. офлайн (`!isOnlineAtom`) → `updateErrorAtom = «Нет подключения к интернету»`, состояние `error`, диалог видим;
4. нет `zipDownloadUrlAtom` → открыть страницу релизов в браузере;
5. иначе: `updateDialogVisibleAtom = true`, `updateProgressAtom = 0`, `updateErrorAtom = null`, последовательно `downloading` → `extracting` → `installing`; любой шаг упал — состояние `error` с классифицированными `updateErrorKindAtom` + `updateErrorAtom`; сырая ошибка уходит в глобальный обработчик (`reportError`) **только для непредвиденных видов** (`unknown` / `install-generic`, см. «Диагностика ошибок обновления»), предвиденные виды показываются лишь человекочитаемым текстом в диалоге.

**Тайминг очистки:** `cleanupUpdateFiles()` вызывается в **начале** потока (перед скачиванием — чистит остатки прошлого запуска), а НЕ в `finally`. Файлы никогда не удаляются, пока сессия `PackageInstaller` может их читать (раньше `finally` удалял APK сразу после старта интента установщика — причина «Возникла проблема с файлом приложения»). Дополнительно при ошибке до установки (скачивание, проверка целостности, распаковка) каталог обновлений очищается в `catch` `performUpdate`; после перехода в `installing` очистка не выполняется.

**Фолбэк скачивания (зеркала):** если `downloadUpdateZip` упал (Forgejo ответил при проверке, но «умер» до тапа «Обновить»), `downloadUpdateZipWithFallback` (`src/shared/model/updateInstallFallback.ts`) один раз перезапрашивает `fetchLatestRelease()` и, если у свежего релиза `zipDownloadUrl` **отличается** от упавшего URL **и версия не старше** упавшей (`compareVersions(release.version, failedVersion) >= 0`, где `failedVersion` — `latestVersionAtom`), сбрасывает `updateProgressAtom` в 0, обновляет `latestVersionAtom`/`releaseUrlAtom`/`zipDownloadUrlAtom` (ссылка «Открыть в браузере» в диалоге ошибки ведёт на живую страницу) и повторяет скачивание с новым URL. Ретрай ровно один, без циклов. Если релиз недоступен, `zipDownloadUrl` пуст/совпадает с упавшим URL, версия фолбэка старше упавшей или повторное скачивание тоже упало — пробрасывается исходная ошибка (существующий поток `setErrorState`). Вместе с URL обновляется и `sha256SumsUrlAtom`: повторная попытка проверяет digest по sums-ассету свежего релиза. Решение о ретрае — чистый хелпер `getFallbackDownloadUrl(failedUrl, failedVersion, release)` (тесты рядом, `updateInstallFallback.test.ts`). Фолбэк применяется **только** к шагу скачивания: ошибки распаковки/установки обрабатываются как раньше. Таймаут-ошибка скачивания — легитимный триггер ретрая: `downloadFileWithTimeout` бросает её после 10-минутного бюджета, и фолбэк перезапрашивает свежий релиз с зеркал (Forgejo → Codeberg → GitHub) так же, как при любой другой ошибке скачивания.

### Классификация ошибок обновления

Ошибки самообновления классифицируются структурно в `src/shared/lib/update-service/installErrorMessage.ts`:

- `classifyUpdateError(rawError)` → `{ kind, message }`, где `kind` — `UpdateErrorKind`, а `message` — всегда непустой человекочитаемый русский текст;
- `GENERIC_ERROR_MESSAGE` — общий текст для неклассифицируемых ошибок.

Основной путь классификации — **машинный код отказа**: нативный модуль `apk-installer` передаёт его первым аргументом `Promise.reject` (Expo доставляет его в `error.code`). Кодами служат имена статусов `PackageInstaller` (`STATUS_FAILURE_ABORTED`, `STATUS_FAILURE_BLOCKED`, …), а для несовпадения подписей выделен отдельный код `INSTALL_SIGNATURE_MISMATCH` — SDK сообщает его лишь грубым статусом `STATUS_FAILURE_INCOMPATIBLE`.

`kind` (порядок проверки в `classifyUpdateError`):

| Условие (код, либо легаси-подстрока в сообщении)                                   | `kind`                 | Текст ошибки                                                                              |
| ---------------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------- |
| `INSTALL_SIGNATURE_MISMATCH` (код) / `INSTALL_FAILED_UPDATE_INCOMPATIBLE` (легаси) | `install-signature`    | подписи установленной и новой версии различаются — удалите приложение и установите заново |
| `Нет подключения к интернету`                                                      | `offline`              | «Нет подключения к интернету»                                                             |
| `ERR_DOWNLOAD` / `Network request failed`                                          | `download`             | «Не удалось скачать обновление. Проверьте подключение и попробуйте снова»                 |
| `No .apk file found` / `Extracted APK is missing` / `unzip`                        | `extract`              | «Не удалось распаковать обновление. Повторите попытку или скачайте его из браузера»       |
| `STATUS_FAILURE_ABORTED` (код или легаси)                                          | `install-aborted`      | «Установка отменена»                                                                      |
| `STATUS_FAILURE_BLOCKED` (код или легаси)                                          | `install-blocked`      | «Установка заблокирована системой»                                                        |
| `STATUS_FAILURE_CONFLICT` (код или легаси)                                         | `install-conflict`     | «Конфликт версий: обновление несовместимо с установленной версией»                        |
| `STATUS_FAILURE_INCOMPATIBLE` (код или легаси)                                     | `install-incompatible` | «Обновление несовместимо с этим устройством или версией Android»                          |
| `STATUS_FAILURE_INVALID` (код или легаси)                                          | `install-invalid`      | «Файл обновления повреждён»                                                               |
| `STATUS_FAILURE_STORAGE` (код или легаси)                                          | `install-storage`      | «Недостаточно места для установки обновления»                                             |
| `STATUS_FAILURE` (generic) или любая другая `Error` без известного кода            | `install-generic`      | «Не удалось установить обновление»                                                        |
| вход не `Error` (или `Error` без сообщения и без известного кода)                  | `unknown`              | «Не удалось установить обновление»                                                        |

Поиск подстрок в тексте — **легаси-фолбэк**, он включается только если у ошибки нет известного кода (ошибки старых сборок нативного модуля, скачивание/распаковка, прочие JS-ошибки). Для ошибок установки из текущего `apk-installer` код имеет приоритет и не зависит от формата сообщения.

Сырая ошибка при этом **всегда** логируется через `console.error` (диагностика), а в глобальный обработчик `reportError(installError, 'Ошибка обновления приложения')` (`shared/model/error-dialog`) она попадает **только для непредвиденных видов** (`isUnexpectedUpdateError(kind) === true`, т.е. `kind === 'unknown' || kind === 'install-generic'`). Предвиденные виды (все остальные: `download`, `extract`, `offline`, `install-signature`, `install-aborted`, `install-blocked`, `install-conflict`, `install-incompatible`, `install-invalid`, `install-storage`) уже имеют курируемый русский текст в диалоге, и глобальная модалка только накладывала бы поверх него сырой технический текст. Намеренная отмена установщика (`install-aborted`) — предвиденный вид, поэтому глобального диалога не вызывает (как и раньше). Предикат `isUnexpectedUpdateError(kind)` (`src/shared/lib/update-service/installErrorMessage.ts`) построен на явном allowlist «предвиденных» видов: вид, добавленный позже, по умолчанию считается непредвиденным, пока его сообщение не откурировано, — так новая неисследованная ошибка не потеряется для диагностики. Логика живёт в `handleUpdateFailure` (`src/shared/model/updateInstallFlow.ts`) и вызывается и из `performUpdate`, и из `resumeUpdateAfterPermissionAction`.

### Действия в диалоге ошибки

`src/widgets/update-status/ui/UpdateDialogError.tsx` получает `errorKind`, `errorMessage`, `onRetry`, `onOpenReleases`, `onClose`:

- `download | extract | offline | install-aborted | install-generic | unknown` — primary-кнопка **«Повторить»** (`startUpdate`), secondary «Открыть в браузере», tertiary «Закрыть»;
- `install-signature | install-blocked | install-conflict | install-incompatible | install-invalid | install-storage` — primary **«Открыть в браузере»** (повтор часто бесполезен: проблема в подписи/устройстве/месте), secondary «Повторить», tertiary «Закрыть».

`UpdateDialog` передаёт `errorKind ?? 'unknown'` и `errorMessage ?? GENERIC_ERROR_MESSAGE` — модалка всегда показывает человекочитаемый текст.

### Диагностика ошибок обновления (две ветки UX)

Ошибки самообновления делятся на две ветки:

- **Предвиденные** (`isUnexpectedUpdateError(kind) === false`): показываются **только** внутри диалога обновления человекочитаемым русским текстом (`updateErrorAtom`). Никакого глобального диалога и никакого сырого технического текста — текущее поведение сохраняется.
- **Непредвиденные** (`kind === 'unknown' || 'install-generic'`): причина неизвестна, поэтому **дополнительно** открывается глобальная модалка ошибки (`reportError(error, 'Ошибка обновления приложения')`), где пользователь видит сырые детали и может снять скриншот / отправить разработчику. Диалог обновления при этом продолжает показывать свой общий текст (`GENERIC_ERROR_MESSAGE`) и действия поверх глобальной модалки.

Глобальная модалка (`ErrorDialog`) рендерит поле «Детали ошибки» из `getErrorDetail` (`shared/lib/error-utils.ts`): для `Error` — `error.stack || error.message` (полный стек), для строки — саму строку, для объекта — `JSON.stringify`. То есть пользователю доступен не только текст, но и стек/имя ошибки. Кнопка «Копировать» копирует сообщение и детали целиком.

### Разрешение установки из этого источника

После распаковки APK `startUpdateAction` вызывает `canRequestPackageInstalls()`:

- разрешение есть → сразу `installing` → `installApk`;
- разрешения нет → путь APK сохраняется в module-level `pendingApkPath`, состояние `permission` (диалог «Требуется разрешение»).

Когда пользователь возвращается из настроек (`AppState` → `active`, debounce 500 мс), `resumeUpdateAfterPermissionAction`:

1. если состояние не `permission` — выход;
2. повторно `canRequestPackageInstalls()` + проверка существования APK (`apkFileExists`) через чистый хелпер `decidePermissionResume`:
   - `wait` (разрешения всё ещё нет) — остаёмся в `permission`;
   - `install` (разрешение есть, APK на месте) — `installing` → `installApk`;
   - `restart` (разрешение есть, APK пропал) — перезапуск всего потока `startUpdateAction`.

`resetUpdateAction` очищает `pendingApkPath` и возвращает атомы в исходное состояние.

### Сервис update-service

`src/shared/lib/update-service/updateService.ts`:

| Функция                                                                            | Назначение                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `downloadUpdateZip(url, onProgress?, timeoutMs = DOWNLOAD_TIMEOUT_MS, integrity?)` | Скачивание ZIP через `File.createDownloadTask` (expo-file-system) в `<cache>/updates/slovo-propovedi-update.zip`; прогресс в процентах через колбэк. Guard: URL только `https://` и только релизы нашего репозитория (`ALLOWED_UPDATE_URL_PREFIXES`, см. «Целостность обновления»). Перед скачиванием обязателен `SHA256SUMS.txt` (URL передаётся в `integrity.sha256SumsDownloadUrl`); после скачивания digest ZIP сверяется с sums-файлом. Отсутствие sums, битый/несовпадающий digest — ошибка до распаковки (см. «Целостность обновления (SHA-256)»). Таймаут-семантика: бюджет `DOWNLOAD_TIMEOUT_MS` = 10 минут; по истечении `AbortController` отменяет нативную закачку; частичный файл удаляется при любой ошибке скачивания. |
| `extractApkFromZip(zipPath)`                                                       | Поиск первого `.apk` внутри архива (`listContents`) с проверкой пути на traversal (`..`/абсолютный путь → ошибка), селективная распаковка (`unzip`, `react-native-zip-archive`) и переименование в `update.apk` — оригинальное имя `Slovo.Propovedi v<версия>.apk` содержит пробелы и небезопасно для shell.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `installApk(apkPath)`                                                              | Если доступен локальный модуль `apk-installer` — установка через `PackageInstaller` (сессия, стриминг APK, commit; результат приходит broadcast'ом). Иначе — фолбэк `IntentLauncher.startActivityAsync(VIEW_ACTION, ...)` (Expo Go / экзотика).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `canRequestPackageInstalls()`                                                      | Обёртка над нативным `canRequestPackageInstalls()`; при недоступности модуля возвращает `true` (фолбэк-установщик сам решает).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `openInstallPermissionSettings()`                                                  | Открывает системный экран «Разрешить установку из этого источника» (`Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `apkFileExists(apkPath)`                                                           | Проверка существования APK на диске (`new File(path).exists`, `updateFiles.ts`) — используется при возобновлении после разрешения.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `cleanupUpdateFiles()`                                                             | Удаление каталога `<cache>/updates` (вызывается в начале потока обновления); ошибки логируются, не бросаются. На не-Android — no-op.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

Все функции установки бросают ошибку при вызове не на Android (`assertAndroid`) — Fail Fast.

Утилита скачивания с таймаутом вынесена в `src/shared/lib/fs/downloadFileWithTimeout.ts` и стала общей: её использует и `downloadUpdateZip` (10-минутный бюджет), и импорт аудио из YouTube/Invidious (15 минут, отмена при размонтировании формы через внешний `AbortSignal`) — см. [features/admin.md](./admin.md) → «Импорт аудио из YouTube / Invidious». Сообщение таймаута намеренно нейтральное — `Download timed out after <Xs>`, без префикса `[updateService]`; классификатор ошибок обновления (`installErrorMessage.ts`, `DOWNLOAD_HINTS`) узнаёт его по подстроке `'Download timed out'`, поэтому вид `download` и его русский текст не изменились. Помимо абсолютного бюджета действует stall-guard: если 30 секунд (`DOWNLOAD_STALL_TIMEOUT_MS`) не приходит ни одного тика прогресса, закачка обрывается с сообщением `Download stalled: no progress for 30s` — `DOWNLOAD_HINTS` относит его к тому же виду `download` (прецедент — stall-guard в audio-cache, [features/audio-cache.md](./audio-cache.md)).

### Целостность обновления (SHA-256)

Контракт релиза: к релизу прикладывается `SHA256SUMS.txt` со стандартными строками `<hex>  <filename>` (регистр digest'а и имени файла сравнивается без учёта регистра; поддерживается бинарный маркер `*`). Строка должна покрывать именно ZIP-ассет, с которого скачивается обновление.

Поток `downloadUpdateZip` (`src/shared/lib/update-service/updateService.ts`):

1. `assertAllowedUpdateUrl` (`downloadUrlPolicy.ts`) — URL должен начинаться с одного из префиксов `ALLOWED_UPDATE_URL_PREFIXES` (= `RELEASE_DOWNLOAD_URL_PREFIXES` из `src/shared/config/repository.ts`, собраны из тех же переменных: `<origin>/<org>/<repo>/releases/download/` для Forgejo и Codeberg, `https://github.com/<org>/<repo>/releases/download/` для GitHub; строгая проверка формата в `env.ts` не даёт значению переменной расширить префикс) (редиректы GitHub на CDN проходит нативный загрузчик). Хвост после префикса не должен содержать сегментов `..` (в т.ч. `%2e%2e`) и `\`. Проверка строковая, **не** через `new URL(...).hostname`: URL-полифил React Native разбирает адрес регуляркой и для `https://evil.example/@github.com/…` вернул бы hostname `github.com`. Чужой хост или чужой репозиторий на том же хосте → ошибка.
2. `downloadChecksumText` (`checksumVerification.ts`) — скачивает текст `SHA256SUMS.txt` (таймаут 10 с). Если у релиза нет sums-ассета → ошибка **до** скачивания ZIP (fail-closed).
3. Скачивается ZIP.
4. `verifyDownloadedZipChecksum` — имя ассета берётся из URL ZIP, digest ищется в sums-файле, затем нативный `apk-installer.computeSha256` (стриминговый `MessageDigest`, lowercase hex) считает digest скачанного файла. Нет строки для ассета или digest не совпал → ошибка **до** распаковки, скачанный ZIP удаляется (`cleanupUpdateFiles`).

Отсутствие/повреждение sums и несовпадение digest трактуются как непредвиденная ошибка (`install-generic`/`unknown`): диалог показывает общий текст, а сырая деталь уходит в глобальный обработчик для диагностики. Распаковка и `PackageInstaller` до успешной проверки не запускаются. Zip-slip дополнительно блокируется в `extractApkFromZip`: запись с `..`-сегментом или абсолютным путём отвергается (`zipEntrySafety.ts`).

### Локальный модуль apk-installer

`modules/apk-installer` — локальный Expo-модуль (Kotlin, `expo-modules-core`), подключён через `"apk-installer": "file:./modules/apk-installer"` в корневом `package.json`. API:

- `installApk(apkPath)` — создаёт `PackageInstaller.SessionParams(MODE_FULL_INSTALL)` с `setAppPackageName(context.packageName)` (self-update), стримит APK в сессию (`openWrite("base.apk", 0, -1)` → `fsync`), коммитит с `PendingIntent` broadcast (`FLAG_UPDATE_CURRENT | FLAG_MUTABLE`). Перед созданием сессии сверяет SHA-256 сертификата подписи APK с сертификатом установленного приложения (`getPackageArchiveInfo`/`getPackageInfo`; API 28+ — `GET_SIGNING_CERTIFICATES`, ниже — `GET_SIGNATURES`): несовпадение или нечитаемый APK → reject с кодом `INSTALL_SIGNATURE_MISMATCH` без создания сессии (defense-in-depth поверх SHA-256 ZIP). Promise резолвится из `BroadcastReceiver` (`STATUS_SUCCESS` → `{ status: 'success' }`; `STATUS_PENDING_USER_ACTION` → запуск системного диалога подтверждения; failure-статусы → reject с описанием). При self-update процесс обычно убивается до `STATUS_SUCCESS` — JS трактует промис как fire-and-forget после commit.
- `canRequestPackageInstalls()` — `packageManager.canRequestPackageInstalls()` (API 26+; ниже — `true`).
- `computeSha256(fileUri)` — стриминговый SHA-256 (`java.security.MessageDigest`, буфер) по файлу; возвращает lowercase hex. Используется проверкой целостности ZIP перед распаковкой; при отсутствии нативного модуля бросает ошибку (веб/Expo Go не устанавливают APK).
- `openInstallPermissionSettings()` — системный экран разрешения.
- `isApkInstallerAvailable()` — безопасная проверка наличия нативного модуля (try/catch вокруг `requireNativeModule`; `false` в Expo Go / web).
- Чистая логика статусов (`ApkInstallStatuses`) покрыта JVM-юнит-тестами (`modules/apk-installer/android/src/test/...`) — `yarn test:native` (см. [`../contracts/native-modules.md`](../contracts/native-modules.md) → «Unit-тесты нативного кода»).

### Разрешение и зависимость

- **`REQUEST_INSTALL_PACKAGES`** объявлен в `app.config.ts` (`android.permissions`) и в закоммиченном `android/app/src/main/AndroidManifest.xml` (CI `prebuild --clean` регенерирует манифест из `app.config.ts`, локальные gradle-сборки используют закоммиченный).
- **Android auto-backup включён** (`android.allowBackup: true` в `app.config.ts`, правила — `plugins/withBackupRules.ts`): данные приложения (плейлисты, история, настройки) намеренно попадают в системный бэкап/Seedvault и переносятся между устройствами; чувствительное исключено через `dataExtractionRules`/`fullBackupContent` — prefs-файл `expo-secure-store` (`SecureStore.xml`) в бэкап не попадает (токены на Android запечатаны Keystore).
- **`SYSTEM_ALERT_WINDOW` заблокирован** (`android.blockedPermissions` в `app.config.ts`, `tools:node="remove"` в манифесте): приложение не запрашивает «поверх других приложений» в рантайме, разрешение осталось от debug-тулинга (release-манифест чист — проверено по merged prodRelease manifest; debug-сборки добавляют её обратно для dev-оверлеев RN — это ожидаемо).
- **`react-native-zip-archive`** — распаковка ZIP-ассета (см. [`../decisions.md`](../decisions.md) → Approved stack → Обновления).
- **`modules/apk-installer`** — локальный модуль для `PackageInstaller` (см. [`../decisions.md`](../decisions.md) → Approved stack → Обновления).

## Push-уведомления vs диалог

Категория `app-update` содержит два действия, оба открывают приложение:

| Триггер                            | Действие                                                                                                                                                             |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Автооткрытие при старте приложения | Диалог подтверждения (`checkForUpdateAction` ставит `updateDialogVisibleAtom = true` в конце экшена — после секции push) — каждый запуск, пока доступна новая версия |
| Push: кнопка «Обновить»            | In-app установка: `startUpdateAction(ctx)` — диалог открывается автоматически с прогрессом                                                                           |
| Push: кнопка «Перейти»             | Открытие страницы релизов в браузере (`Linking.openURL`)                                                                                                             |

Push обрабатывается через `useUpdateNotificationResponse`: `start-in-app-update` запускает `startUpdateAction` (диалог виден благодаря `updateDialogVisibleAtom`), `open-release-url` ведёт в браузер.

## Push-уведомления

`src/shared/lib/notifications/`:

- `ensureNotifications.ts` — ленивый синглтон `ensureNotifications` (динамический импорт `expo-notifications`, установка `setNotificationHandler` один раз за сессию; возвращает `null` при ошибке загрузки). Не зависит от остальных модулей папки — разрывает цикл зависимостей. Файл назван по единственному публичному экспорту (конвенция как у `usePlayer.ts`); прежнее имя `notificationsApi.ts` конфликтовало по регистру с тип-фасадом `NotificationsApi.ts` на файловых системах без учёта регистра, отсюда переименование.
- `notificationsHelpers.ts` — `scheduleNotification`, `requestPermissions`, `hideNotification` (в Expo Go — no-op). Перед планированием/скрытием уведомления гарантирует регистрацию категории через мемоизированный промис `ensureCategory()` (один вызов `setupUpdateNotificationCategory` за сессию; в `requestPermissions` — fire-and-forget). `scheduleNotification(content, identifier, groupId, channelId?)` — необязательный `channelId`: на Android превращается в `trigger: { type: 'channel', channelId }` (уведомление уходит в указанный канал, звук/важность канала управляют поведением), на остальных платформах `trigger: null`. Необязательный `content.sound` (`null | boolean | string`) пробрасывается в контент (по умолчанию `null`). **Внимание (iOS):** `null` декодируется в nil → системный звук по умолчанию (`NotificationRecords.swift`), тишина гарантируется только `sound: false`; на Android 8+ звук управляется каналом, контентный `sound` игнорируется.
- `notificationActions.ts` — `setupUpdateNotificationCategory` (категория `app-update` с действиями `start-in-app-update` («Обновить») и `open-release-url` («Перейти»), канал `app-update`), `addNotificationResponseListener`.
- `NotificationsApi.ts` — тип-фасад над `expo-notifications`.

Граф зависимостей ацикличен: `notificationsHelpers → notificationActions → ensureNotifications`; `index.ts` реэкспортирует публичное API.

При доступном обновлении `checkForUpdateAction` планирует локальное уведомление «Доступна новая версия» (если для этой версии ещё не показывалось — ключ `LAST_UPDATE_NOTIFIED_KEY`).

### Поток планирования уведомления

1. `requestPermissions()` — запрос разрешений (в Expo Go возвращает `false`).
2. `scheduleNotification({ title, body, categoryIdentifier: 'app-update', data: { releaseUrl } }, UPDATE_NOTIFICATION_ID, UPDATE_NOTIFICATION_GROUP)` — отложенное уведомление с `trigger: null` (мгновенное).
3. запись `LAST_UPDATE_NOTIFIED_KEY = release.version`, чтобы не повторять уведомление на ту же версию.

## Фича update-notification

`src/features/update-notification/lib/useUpdateNotificationResponse.ts` — `useUpdateNotificationResponse()`, вызывается в `_RootLayout`. Слушает ответы на push; при `actionIdentifier === 'start-in-app-update'` запускает `startUpdateAction(ctx)` (in-app установка с автоматически открытым диалогом); при `actionIdentifier === 'open-release-url'` открывает `releaseUrl` через `Linking.openURL` (только `https://`).

### compareVersions

`compareVersions(a, b)` (`src/shared/lib/version-check/compareVersions.ts`) нормализует версии (`normalizeVersion`): убирает `v` и всё после `-`, разбивает на части по `.` и сравнивает покомпонентно (отсутствующие части = 0). Возвращает `1` если `a > b`, `-1` если `a < b`, иначе `0`.

## Связанные документы

- [state.md](./state.md) — атомы обновления в карте состояния
- [offline-and-network.md](./offline-and-network.md) — гейт проверки по `isOnlineAtom`
- [web.md](./web.md) — PWA обновляется через Service Worker, диалог отключён на `Platform.OS === 'web'`
- [storage.md](../contracts/storage.md) — ключ `last-update-notified-version`
- [../decisions.md](../decisions.md) — `react-native-zip-archive` в Approved stack
