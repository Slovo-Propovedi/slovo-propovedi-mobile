# Building Locally

This document describes how to build the app locally without relying on EAS Cloud.
Local builds are the FLOSS-compliant path — no proprietary services required.

AI-агенты не запускают gradle-сборки и установку приложения — только пользователь (работа через запущенный пользователем дев-сервер). `npx expo prebuild` агентам разрешён. Контракт агентов описан в [AGENTS.md](../AGENTS.md).

## Prerequisites

| Tool        | Version        | Notes                                                 |
| ----------- | -------------- | ----------------------------------------------------- |
| Node.js     | >= 22.x        | Current LTS. Check with `node --version`.             |
| Yarn        | 1.22.x         | Classic Yarn. No `dlx` support.                       |
| JDK         | >= 17          | OpenJDK 17 or newer. Expo SDK 58 + React Native 0.88. |
| Android SDK | API 35+        | Install via Android Studio or `sdkmanager`.           |
| NDK         | 27.1.12297006  | Pinned by React Native 0.88 (`react-native/gradle/libs.versions.toml`). Install via `sdkmanager "ndk;27.1.12297006"`. |
| Xcode       | 16+            | macOS only. Required for iOS builds.                  |

## Android Release Build

### Quick Build (debug-signed)

```bash
yarn build-local-release:android
```

This runs `cd android && ./gradlew assembleProdRelease`.

The output APK is located at:

```
android/app/build/outputs/apk/prod/release/app-prod-release.apk
```

The exact file name may carry an `-unsigned` suffix depending on the
signing configuration.

### TV Build

The TV build is a **separate app** (`ru.slovopropovedi.tv`, label «Слово.Проповеди ТВ»),
published as its own release asset, so it can be installed next to the phone app on
one device (a projector/tv box plus a phone):

```bash
yarn build-local-release:android:tv   # cd android && ./gradlew assembleTvRelease
```

Output: `android/app/build/outputs/apk/tv/release/app-tv-release.apk`.

Both variants are the same JS app (`react-native-tvos`); only the installed
identity and the launcher label differ. Build both in one invocation with
`cd android && ./gradlew assembleProdRelease assembleTvRelease`.

> **Note:** When no release keystore is configured (see below), release
> builds fall back to the debug keystore (`android/app/debug.keystore`).
> That is fine for development and testing, but **not accepted by Google
> Play or F-Droid** — and a debug-signed public release is forgeable.

### Signing for Production

Release signing is implemented by the local config plugin
`plugins/withReleaseSigning.ts`, which patches the generated
`android/app/build.gradle` on every `expo prebuild`. It adds a `release`
signing config that reads four environment variables at Gradle
*configuration* time:

| Variable                | Meaning                                            |
| ----------------------- | -------------------------------------------------- |
| `RELEASE_STORE_FILE`    | Path to the release keystore (`.keystore`/`.jks`; абсолютный путь или относительный от `android/app`) |
| `RELEASE_STORE_PASSWORD`| Keystore password                                  |
| `RELEASE_KEY_ALIAS`     | Key alias inside the keystore                      |
| `RELEASE_KEY_PASSWORD`  | Password for that key                              |

When `RELEASE_STORE_FILE` is unset or empty, the `release` signing config
stays empty and `buildTypes.release` keeps signing with
`signingConfigs.debug` — local builds and CI without the release secret
stay green. **Release builds signed with the debug key are dev-only.**

#### Generate a release keystore

```bash
keytool -genkeypair -v -storetype PKCS12 \
  -keystore release.keystore \
  -alias my-key-alias \
  -keyalg RSA -keysize 2048 \
  -validity 10000
```

Then export the four variables (or pass them inline) and build:

```bash
export RELEASE_STORE_FILE="$PWD/release.keystore"
export RELEASE_STORE_PASSWORD='…'
export RELEASE_KEY_ALIAS='my-key-alias'
export RELEASE_KEY_PASSWORD='…'
yarn build-local-release:android
```

The keystore file itself is git-ignored (`.gitignore`: `*.keystore`, with
the two canonical debug keys re-included). Keep it out of the repository.

#### CI secrets (Forgejo)

`actions/release-android` (the local fallback build called from `release.yml`)
restores the keystore right after `expo prebuild --clean` and exports the
`RELEASE_*` variables for the build step. Configure these repository secrets:

| Secret                          | Content                                            |
| ------------------------------- | -------------------------------------------------- |
| `ANDROID_KEYSTORE_BASE64`       | `base64 -w0 release.keystore` (the keystore bytes) |
| `ANDROID_KEYSTORE_PASSWORD`     | Keystore password (`RELEASE_STORE_PASSWORD`)       |
| `ANDROID_KEY_ALIAS`             | Key alias (`RELEASE_KEY_ALIAS`)                    |
| `ANDROID_KEY_PASSWORD`          | Key password (`RELEASE_KEY_PASSWORD`)              |

If `ANDROID_KEYSTORE_BASE64` is absent the restore step fails the release
(a debug-signed release is never published). No secret value is ever echoed.

After the build, the **Verify APK signing certificate** step checks that the
APK is signed with THE release key, not just with some keystore: `apksigner
verify --print-certs` must report exactly one signer whose certificate
SHA-256 is listed in the org **variable** `APK_SIGNER_SHA256` (64 hex, as
apksigner prints it). Otherwise the release stops before anything is zipped
or published — a wrong keystore in the secrets would ship an APK that in-app
updates reject and the landing refuses to serve. The same variable is used by
the landing APK refresh. It is public (the digest is in every signed APK and in
`public/.well-known/assetlinks.json`), hence a variable, not a secret;
"Validate required vars" checks its format before the native build.

| Variable            | Content                                                                 |
| ------------------- | ----------------------------------------------------------------------- |
| `APK_SIGNER_SHA256` | Release certificate SHA-256, e.g. `43f8df039d37ade81a17b7ae8edf8e431c7fd87ba160fd8c09c6281a54706d9b`; comma-separated `old,new` during a key rotation |

> **⚠️ One-time migration:** switching an existing installation from the
> debug signature to a real release signature makes Android reject an
> in-place update (`INSTALL_FAILED_UPDATE_INCOMPATIBLE`). Users on a
> debug-signed release must reinstall the app once; only afterwards do
> normal in-place updates work again.

For full details, see the
[Android signing guide](https://developer.android.com/build/publish/app-signing).

## iOS Release Build

iOS builds require **macOS** with Xcode installed.

```bash
yarn run:ios -- --configuration Release
```

Then use Xcode's **Archive** flow to create a signed build:

1. Open the project in Xcode.
2. Select **Product → Archive** from the menu.
3. Follow the Archive Organizer prompts to export the `.ipa`.

## Debug Build

For development testing on Android:

```bash
yarn build-local-debug:android
```

This runs `cd android && ./gradlew assembleDevDebug`.

Output: `android/app/build/outputs/apk/dev/debug/app-dev-debug.apk`

The dev build uses `applicationId = ru.slovopropovedi.dev` and the app name
«Dev Слово.Проповеди», so it installs side by side with the production app
(`ru.slovopropovedi`) and never overwrites it.

## Build Flavors (dev/prod/tv)

The Android project defines three Gradle product flavors to keep the
development build, the production phone app and the TV app separate on the
same device:

| Flavor | Application ID          | App name             | Variants                   |
| ------ | ----------------------- | -------------------- | -------------------------- |
| `dev`  | `ru.slovopropovedi.dev` | Dev Слово.Проповеди  | `devDebug`, `devRelease`   |
| `prod` | `ru.slovopropovedi`     | Слово.Проповеди      | `prodDebug`, `prodRelease` |
| `tv`   | `ru.slovopropovedi.tv`  | Слово.Проповеди ТВ   | `tvDebug`, `tvRelease`     |

All three flavors are applied on every `expo prebuild` by a local config plugin
(see [Prebuild и config-плагины](#prebuild-и-config-плагины) below), so the
committed `android/` folder is plugin-generated output rather than a
hand-maintained source tree.

- The `dev` flavor adds an `applicationIdSuffix` (`.dev`) and a
  `versionNameSuffix` (`-dev`), plus a per-flavor `app_name` string
  (`android/app/src/{dev,prod,tv}/res/values/strings.xml`: «Dev
  Слово.Проповеди» / «Слово.Проповеди» / «Слово.Проповеди ТВ»).
- The `tv` flavor sets a FULL `applicationId` (`ru.slovopropovedi.tv`, not a
  suffix) and keeps the shared code namespace `ru.slovopropovedi`, so
  `MainActivity` is the same class in both apps but Android treats them as two
  independent installations. The phone and TV apps share one keystore and one
  `versionCode` (`major*10000+minor*100+patch`).
- `debuggableVariants = ["devDebug", "prodDebug", "tvDebug"]` — these variants
  run JS from Metro instead of embedding a bundle. Release variants bundle
  JS normally.
- `lint { checkReleaseBuilds = false }` disables release-build linting.

All flavors share the same launcher icon (from `src/main/res`);
per-flavor overrides can be added later under `android/app/src/<flavor>/res/`.

`yarn run:android` builds the `devDebug` variant by default — it installs
as a separate app and never overwrites the production build. To run the
prod variant locally: `yarn run:android:prod`.

> **Важно (запуск нужного флейвора):** Expo CLI берёт схему dev-client
> (`scheme://expo-development-client/?url=...`) только из главного
> `AndroidManifest.xml`. Раньше кастомные схемы переехали во флейворные
> манифесты, и CLI, не найдя схемы, запускал базовый prod-пакет. Теперь
> `slovo-propovedi-dev` объявлена в главном манифесте через
> `plugins/withDevClientScheme.ts`. Чтобы вычистить её из prod, prod-флейворный
> манифест (`plugins/flavorManifests.ts`, `buildProdFlavorManifest`) добавляет ВТОРОЙ intent-filter,
> попиксельно повторяющий main-фильтр dev-схемы, но с `tools:node="remove"`
> на его `<data>`: merger схлопывает фильтры с одинаковым набором
> action/category/data (tools-атрибуты на идентичность не влияют), поэтому в
> prod-merge оба фильтра сливаются в один и data-level remove срабатывает
> внутри него, убирая `<data>`. От слитого фильтра остаются только
> action/category — VIEW без `<data>` не матчит ни одного URI, т.е. фильтр
> инертен. VIEW-фильтр prod'а с `slovo-propovedi` removal не задевает, поэтому
> при параллельной установке схема однозначно резолвится в dev-приложение. Как
> следствие `yarn run:android` открывает dev-сборку и reload по `r` работает, а
> `yarn run:android:prod` — prod-сборку; явный `adb shell am start` больше не
> нужен.

### Relaunching the Dev App (`yarn dev:launch`)

The dev flavor loads JS from Metro over `localhost:8081`, which requires
an `adb reverse` tunnel. That tunnel is ephemeral — it is lost when the
phone is re-plugged or adb restarts, and the app then shows a white
screen. To resume the dev app on the connected phone without a full
rebuild:

```bash
yarn dev:launch
```

This runs, in order:

1. `adb reverse tcp:8081 tcp:8081` — sets up the Metro reverse tunnel;
2. `adb shell am force-stop ru.slovopropovedi.dev` — force-stops the dev
   app so JS reloads from a clean state (fixes the white screen);
3. `adb shell am start -n ru.slovopropovedi.dev/ru.slovopropovedi.MainActivity`
   — relaunches the dev app's launcher activity.

Prerequisite: Metro must be running (`yarn start` in another terminal).
This works only for the dev flavor (package `ru.slovopropovedi.dev`).

## Prebuild и config-плагины

`npx expo prebuild --platform android --clean` полностью регенерирует
`android/` из `app.config.ts` + плагинов — ручные правки в `android/`
делать НЕ нужно (и бессмысленно: затрутся). Все нативные кастомизации
Android воспроизводятся локальными config-плагинами:

- `plugins/withAndroidFlavors.ts` — product flavors `dev`/`prod`/`tv`
  (`applicationIdSuffix ".dev"`, `versionNameSuffix "-dev"`, полный
  `applicationId "ru.slovopropovedi.tv"` у `tv`),
  `debuggableVariants = ["devDebug", "prodDebug", "tvDebug"]`,
  `lint { checkReleaseBuilds = false }`, `pickFirsts` для `libworklets.so`
  (4 ABI; конфликт из-за CMake IMPORTED target expo-modules-core) и
  per-flavor `strings.xml` («Dev Слово.Проповеди» / «Слово.Проповеди» /
  «Слово.Проповеди ТВ»).
- `plugins/withAndroidBuildMaintenance.ts` — отключение lint/lintVital\*
  для library-проектов в корневом `build.gradle`,
  `org.gradle.jvmargs=-Xmx4096m -XX:MaxMetaspaceSize=2g`, строка `.kotlin/`
  в `android/.gitignore`.
- `plugins/withDevClientScheme.ts` — добавление схемы
  `slovo-propovedi-dev` в отдельный VIEW + DEFAULT + BROWSABLE-фильтр
  `.MainActivity` главного манифеста (нужна Expo CLI для запуска dev-client;
  на MAIN/LAUNCHER-фильтр её вешать нельзя — `<data>` сузил бы launcher-интент
  до URI и иконка пропала бы). Prod-флейвор
  (`plugins/flavorManifests.ts`, `buildProdFlavorManifest`) вычищает эту схему фильтром-близнецом main-фильтра
  с `tools:node="remove"` на `<data>`: merger схлопывает фильтры с одинаковым
  набором action/category/data, remove срабатывает внутри слитого фильтра, и от
  него остаётся инертный VIEW-фильтр без `<data>` (VIEW без data не матчит ни
  одного URI). VIEW-фильтр prod'а с `slovo-propovedi` не задет.
- `plugins/withDebugKeystore.ts` — восстановление канонического `debug.keystore`
  из корня репозитория (`debug.keystore`, вне `android/`, поэтому переживает
  `prebuild --clean`) в `android/app/debug.keystore`. Без этого `--clean`
  сгенерировал бы новый отладочный ключ → сменилась бы подпись → Expo CLI
  удалял бы уже установленную debug-сборку (`INSTALL_FAILED_UPDATE_INCOMPATIBLE`),
  задевая оба флейвора сразу. Если корневой файл отсутствует, плагин падает с
  ошибкой `withDebugKeystore:` и НЕ даёт Expo молча сгенерировать новый ключ.
  Ротация ключа осознанно = принудительное удаление обеих (dev и prod)
  debug-установок.
- `plugins/withSplashWindowBackground.ts` — `android:windowBackground`
  `@color/splashscreen_background` в `AppTheme` (`styles.xml`): промежуточный кадр
  между системным сплэшем и первым RN-кадром носит цвет сплэша в светлой и тёмной
  темах (`@color/splashscreen_background` уже имеет `values` и `values-night`
  варианты от `expo-splash-screen`).
- `plugins/withReleaseSigning.ts` — добавляет в `signingConfigs` release-конфиг,
  читающий `RELEASE_STORE_FILE`/`RELEASE_STORE_PASSWORD`/`RELEASE_KEY_ALIAS`/
  `RELEASE_KEY_PASSWORD` на этапе конфигурации Gradle; `buildTypes.release`
  использует release-ключ только если `RELEASE_STORE_FILE` задан, иначе
  откатывается на debug. Идемпотентен (гварды по собственным маркерам),
  debug-конфиг не трогает. См. «Signing for Production» выше.
- `plugins/tv-launcher.ts` (+ `plugins/tvLauncherManifest.ts`) — leanback-манифест
  (`LEANBACK_LAUNCHER` на `.MainActivity`, `android.software.leanback` /
  `android.hardware.touchscreen` с `required="false"`, `android:banner` на
  `<application>`) и копирование `assets/tv-banner.png` в
  `android/app/src/main/res/drawable-xhdpi/tv_banner.png`. Баннер — 640×360 px,
  оранжевый `#f16031` с тёмным знаком; перегенерация — `node scripts/create-tv-banner.mjs`,
  спецификация — [features/tv-navigation.md](features/tv-navigation.md) → «Баннер TV-лаунчера».

Все инъекции идемпотентны; повторный `prebuild --clean` даёт идентичное
дерево.

После prebuild манифест не содержит `com.google.firebase.messaging.*`
meta-data: их срезает `plugins/withAndroidManifestCleanup.ts`;
`expo.modules.updates.*` плагин намеренно НЕ трогает — без этих записей
не работает self-hosted OTA. Плагин зарегистрирован первым в `app.config.ts`,
т.к. manifest-моды применяются в обратном порядке регистрации — так он
выполняется после `expo-notifications` и срезает его meta-data.

Тот же плагин добавляет `density` и `fontScale` в `android:configChanges`
`.MainActivity`. На проекторе/TV переподключение HDMI при пробуждении меняет
плотность экрана; без этих записей Android пересоздаёт Activity — всплывает
сплэш и сбрасывается навигация. С ними смена плотности обрабатывается на месте.
Исправление подтверждено на устройстве (проектор, 2026-12-15): после сна/пробуждения
приложение больше не перезапускается; подтверждённая причина — смена плотности
дисплея при HDMI-переподключении.

**Сплэш и `windowBackground` окна.** `plugins/withSplashWindowBackground.ts`
проставляет `AppTheme` (в `android/app/src/main/res/values/styles.xml`)
`android:windowBackground="@color/splashscreen_background"`. Без этого фон окна
между уходом системного сплэша (`postSplashScreenTheme`) и первым RN-кадром
падал в светлый фон дневной темы (`Theme.AppCompat.DayNight.NoActionBar`) —
вспышка на тёмном экране TV. Ссылка на цветовой ресурс резолвится системой по
квалификатору конфигурации: `values/colors.xml` даёт `#f16031`,
`values-night/colors.xml` — `#000000` (оба генерирует `expo-splash-screen` из
`app.config.ts`), так что промежуточный кадр совпадает со сплэшем в обеих темах.
Плагин идемпотентен и падает с ошибкой, если стиль `AppTheme` отсутствует. JS-часть
по-прежнему удерживает сплэш до готовности контента и темы и красит корневой View
в цвет сплэша (`getSplashBackgroundColor`, `app/_RootLayout.tsx`).

Закоммиченный baseline `android/` собран БЕЗ OTA: prebuild запускается с
пустыми `EXPO_PUBLIC_OTA_URL`/`EXPO_PUBLIC_XPREM_*`, потому что локальный
`.env` не должен протекать в baseline, — `ota.config.ts` видит неполный
набор и отдаёт `updates.enabled: false`. Релизный CI пересобирает `android/`
с реальными `EXPO_PUBLIC_*` значениями и получает полный OTA-набор (update
url, request headers, code signing). Разрешение `POST_NOTIFICATIONS`
объявлено явно в `android.permissions` в `app.config.ts`.

`NODE_BINARY` — машинно-специфичная настройка, в плагин НЕ входит. Если
Gradle не видит node, добавить `NODE_BINARY=/usr/bin/node` (путь от
`which node`) в `~/.gradle/gradle.properties`.

> **Внимание:** свойства из `~/.gradle/gradle.properties` имеют приоритет
> над проектным `android/gradle.properties` — не задавайте там
> `org.gradle.jvmargs`, иначе локальное значение молча перекроет
> плагиновое.

CI: в `actions/release-android` (локальный fallback, вызывается из `release.yml`)
шаг «Configure Gradle for CI» выполняется ПОСЛЕ prebuild и перекрывает
`jvmargs` значениями под 4 ГБ раннер; Android-релиз собирает ОБА APK одной
командой — `assembleProdRelease assembleTvRelease` из
`android/app/build/outputs/apk/{prod,tv}/release/`.

## Установка на Android TV: диагностика несовместимости

Sideload на Android TV/проектор может закончиться сообщением «Приложение не
установлено, так как оно несовместимо с вашим телефоном». Сам манифест к TV уже
готов: `plugins/tv-launcher.ts` добавляет `LEANBACK_LAUNCHER` на `.MainActivity`,
`android:banner="@drawable/tv_banner"` (брендовая плитка в TV-лаунчере) и
объявляет `android.software.leanback` / `android.hardware.touchscreen` с
`required="false"`, а релизный CI прогоняет `npx expo prebuild --clean`, поэтому
эти строки есть в каждом APK, собранном после коммита `9ec5d8c`. Значит причина
отказа — устаревший APK, несовпадение ABI или старая прошивка.

### Что реально лежит в APK

`aapt2` берётся из Android SDK (`$ANDROID_HOME/build-tools/<версия>/aapt2`):

```bash
APK=~/Downloads/slovo-propovedi-v<версия>.apk
AAPT2="$(ls -d "$ANDROID_HOME"/build-tools/*/ | sort -V | tail -1)aapt2"

"$AAPT2" dump badging "$APK" |
  grep -E "package:|sdkVersion|native-code|uses-feature|implied|launchable"

# категории launcher-фильтра (LEANBACK_LAUNCHER) видны только в xmltree:
"$AAPT2" dump xmltree --file AndroidManifest.xml "$APK" | grep -E "category|uses-feature"
```

Как читать вывод:

| Строка `badging`                                                      | Значение                                                                                                                        |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `minSdkVersion:'24'`                                                  | Минимальная прошивка — Android 7.0. На устройстве сравнить с `adb shell getprop ro.build.version.sdk` (24 = Android 7.0).        |
| `uses-feature-not-required: name='android.hardware.touchscreen'`      | ✅ Так и должно быть: тачскрин не требуется, иначе TV-установщик откажет.                                                        |
| `uses-feature: name='android.hardware.touchscreen'` (без `-not-`)     | ❌ Тачскрин требуется — APK собран до `9ec5d8c` либо манифест испорчен.                                                          |
| `uses-feature-not-required: name='android.software.leanback'`         | ✅ Leanback объявлен опциональным (обязательным он быть не должен).                                                              |
| `leanback-launchable-activity: name='…MainActivity'`                  | ✅ Приложение появится в TV-лончере. Строки нет — установится, но иконки на TV не будет.                                         |
| `launchable-activity: name='…MainActivity'`                           | ✅ Обычный MAIN/LAUNCHER на месте (телефоны).                                                                                    |
| `uses-feature: name='android.hardware.wifi'` + `uses-implied-feature` | ⚠️ Wifi стал ОБЯЗАТЕЛЬНЫМ неявно (из `ACCESS_WIFI_STATE`, его тянет expo-updates). Бокс без wifi (только Ethernet) отфильтруется. |
| `native-code: 'arm64-v8a' 'armeabi-v7a'`                              | Список ABI внутри APK. ABI устройства обязан там быть — см. ниже.                                                                |
| `package: name='ru.slovopropovedi' versionCode='…'`                   | Идентификатор и версия; `versionCode` сравнивать с уже установленной (иначе `INSTALL_FAILED_VERSION_DOWNGRADE`).                 |

ABI устройства (не SOC, а именно userspace):

```bash
adb shell getprop ro.product.cpu.abi        # arm64-v8a | armeabi-v7a | x86_64
adb shell getprop ro.product.cpu.abilist    # полный список: arm64-v8a,armeabi-v7a,armeabi
adb shell getprop ro.build.characteristics  # содержит "tv" у TV-прошивок
```

Дешёвые Amlogic/Allwinner-проекторы на Android 12/13 нередко имеют 32-битный
userspace: `ro.product.cpu.abi` = `armeabi-v7a`, хотя SOC 64-битный. Для них APK
без `armeabi-v7a` в `native-code` (ассеты релизов до правки ABI от 2026-12-14)
несовместим.

Подпись (схемы и сертификат):

```bash
APKSIGNER="$(ls -d "$ANDROID_HOME"/build-tools/*/ | sort -V | tail -1)apksigner"
"$APKSIGNER" verify --print-certs "$APK"    # ожидаем v2/v3, один подписант
```

### Какой ассет релиза брать

На странице релиза лежат два ZIP и `SHA256SUMS.txt` (отдельного APK-ассета нет):

| Ассет                            | Внутри                         | Куда ставить             |
| -------------------------------- | ------------------------------ | ------------------------ |
| `slovo-propovedi-v<версия>.zip`   | `Slovo.Propovedi v<версия>.apk` | телефон (прод-приложение, `ru.slovopropovedi`) |
| `slovo-propovedi-tv-v<версия>.zip`| `Slovo.Propovedi TV v<версия>.apk` | TV-проектор (отдельное приложение, `ru.slovopropovedi.tv`) |

В `SHA256SUMS.txt` по строке на каждый ZIP. Оба APK подписаны одним релизным
ключом и несут один `versionCode`.

> **Совместимость:** TV-сборка — отдельное приложение (`ru.slovopropovedi.tv`),
> поэтому ставится РЯДОМ с телефонной (`ru.slovopropovedi`) и не перезаписывает
> её. Оба приложения объявляют одну deep-link схему `slovo-propovedi://`: на
> устройстве с обоими установленными Android покажет диалог выбора приложения
> (известное ограничение, см. [`debt.md`](debt.md)).

> **ABI в релизном ассете:** начиная с первого релизного тега после правки
> `actions/release-android/action.yml` (2026-12-14) шаг «Configure Gradle for CI»
> оставляет `reactNativeArchitectures=armeabi-v7a,arm64-v8a` — отброшены только
> x86/x86_64 (ради памяти 4-ГБ раннера, см. [`docs/decisions.md`](decisions.md)).
> Такой ассет ставится и на 64-битные, и на 32-битные (`armeabi-v7a`)
> TV-боксы/проекторы. **До этого тега** ассеты на странице релиза собраны ещё
> arm64-only, поэтому на 32-битном (`armeabi-v7a`) проекторе до тех пор работает
> только локальная сборка:

```bash
yarn build-local-release:android   # assembleProdRelease, без ABI-тримминга → универсальный APK
```

Локальная сборка берёт `reactNativeArchitectures` из `android/gradle.properties`
(`armeabi-v7a,arm64-v8a,x86,x86_64`), т.е. содержит все ABI. JS в `prodRelease`
вшит в APK — Metro и `adb reverse` не нужны (в отличие от `devDebug`). Без
`RELEASE_*` такой APK подписан debug-ключом: если на устройстве уже стоит
релизная подпись, сначала `adb uninstall ru.slovopropovedi`, иначе
`INSTALL_FAILED_UPDATE_INCOMPATIBLE`.

### Типичные причины по убыванию вероятности

1. **ABI mismatch.** Ассет собран без ABI устройства: релизы до правки ABI
   (2026-12-14) — только `arm64-v8a`, у 32-битного проектора `armeabi-v7a`
   (`native-code` без нужного ABI) → `INSTALL_FAILED_NO_MATCHING_ABIS`.
   Проверить `native-code` в `badging`; скачанный старый APK заменить свежим.
2. **Устаревший APK** — собран до `9ec5d8c` (релизы ≤ v0.39.0) и не содержит
   `touchscreen required="false"`. Видно по строке `uses-feature…touchscreen` в
   `badging`; лечится пересборкой из актуального тега.
3. **Прошивка ниже `minSdkVersion` (API 24 = Android 7.0).**
   `adb shell getprop ro.build.version.sdk` < 24 → `INSTALL_FAILED_OLDER_SDK`.
4. **Фильтрация на стороне установщика** (Play-подобный UI, проверка
   `uses-feature`): тачскрин обязателен либо отсутствует обязательный неявный
   feature (наш случай — `android.hardware.wifi`).
5. **Понижение версии / чужая подпись.** `versionCode` меньше установленного →
   `INSTALL_FAILED_VERSION_DOWNGRADE`; APK подписан другим ключом (debug после
   релизного, другой флейвор) → `INSTALL_FAILED_UPDATE_INCOMPATIBLE`.

### Коды ошибок `adb install`

```bash
adb install -r ~/Downloads/<apk>     # -r: поверх установленного, -d: разрешить downgrade
```

| Код ошибки                           | Что значит                                                    | Что делать                                                                   |
| ------------------------------------ | ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `INSTALL_FAILED_NO_MATCHING_ABIS`    | В APK нет native-библиотек под ABI устройства.                | Взять APK с нужным ABI (`native-code`) или собрать локально (универсальный). |
| `INSTALL_FAILED_OLDER_SDK`           | `minSdkVersion` APK выше версии прошивки.                     | Проверить `ro.build.version.sdk`; «понизить» minSdk нельзя — только другое устройство/прошивка. |
| `INSTALL_FAILED_VERSION_DOWNGRADE`   | Установленный `versionCode` больше, чем в APK.                | `adb install -r -d` или `adb uninstall ru.slovopropovedi` перед установкой.  |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | Подпись APK не совпадает с установленным приложением.         | `adb uninstall ru.slovopropovedi` (и `ru.slovopropovedi.dev`), затем ставить заново. |

## Troubleshooting

### Build fails: "SDK not found"

Ensure `ANDROID_HOME` is set and the SDK is installed:

```bash
echo $ANDROID_HOME
sdkmanager --list
```

### Build fails: "JDK version incompatible"

Expo SDK 58 requires JDK 17 or newer. Check your version:

```bash
java -version
```

### Build fails: "Gradle daemon already running"

```bash
cd android && ./gradlew --stop
```

### Build fails: "Could not resolve dependencies"

Ensure you have network access and try:

```bash
cd android && ./gradlew clean assembleProdRelease
```

### APK not found after build

Check the exact output path:

```bash
find android/app/build/outputs -name "*.apk" -o -name "*.aab"
```
