# Android App Links (глубокие ссылки)

**Слой:** `plugins/flavorManifests.ts` (prod-only https-фильтр), `android/` (prebuild), `public/.well-known/assetlinks.json`, `nginx.conf`, `src/pages/playlist` (сетевой резолв по id), `src/features/sermon-link` (потребитель `?sermon=`)
**Статус:** заявлены 3 маршрута (`/listen`, `/listen/playlist`, `/listen/preacher-playlist`); первые два локально проверены (`yarn web:build` + preview); прод-деплой `assetlinks.json` выполнен, прод отдаёт его с `200` + `application/json` (проверено 2026-11-02); с 2026-12-03 https-фильтр объявлен только prod-флейвором; `/listen/preacher-playlist` добавлен в `plugins/flavorManifests.ts`, prebuild выполнен (`android/app/src/prod/AndroidManifest.xml` пересобран) — проверить на устройстве после сборки/установки релиза пользователем (`yarn run:android`)

## Обзор

Приложение заявляет **Android App Links** для хоста `https://app.slovo-propovedi.ru` — по клику на ссылку этого домена открывается установленное приложение вместо браузера. Хост **не захардкожен**: он берётся из обязательной переменной `EXPO_PUBLIC_WEB_HOSTNAME` (валидируется zod в `src/shared/config/env.ts`, без значения по умолчанию — при незаданной переменной приложение падает fail-fast). Значение обязано совпадать с доменом, на котором задеплоен `assetlinks.json` (prod: `app.slovo-propovedi.ru`); CI инжектит его и в prebuild-, и в gradle-шаг `release.yml`. Для локальной разработки хост может нести порт (`localhost:3000`): веб-ссылки строит `resolveWebUrl` — `http://` для `localhost`/`127.0.0.1`, `https://` для остальных хостов, — а манифест получает значение как есть, поэтому прод-домен в CI остаётся голым. Экспо-роутер навигирует сам, без кастомной linking-конфигурации: заявленные пути совпадают с маршрутами `app/`, параметры приходят через `useLocalSearchParams`, как при обычной внутренней навигации.

Механика (Android):

1. **Манифест** (`<intent-filter android:autoVerify="true">`) заявляет, что приложение умеет открывать https-ссылки указанного хоста и путей. Фильтр живёт **только в prod-флейворе** (`android/app/src/prod/AndroidManifest.xml`, пишется `plugins/flavorManifests.ts`), поэтому единственный verified-обработчик домена — prod-пакет;
2. **assetlinks.json** на том же хосте подтверждает связку `<package_name, отпечаток подписи>` — только при совпадении система считает заявку **verified** и открывает ссылки без системного диалога;
3. Оба артефакта генерируются в репозитории: манифест — prebuild'ом из config-плагинов (`plugins/flavorManifests.ts`), assetlinks.json — лежит в `public/` и попадает в веб-дистрибутив.

Кастомная схема **per-flavor**: поле `scheme` убрано из `app.config.ts`, а `plugins/withAndroidFlavors.ts` пишет source-set манифесты с аддитивным VIEW-фильтром — prod `slovo-propovedi://`, dev `slovo-propovedi-dev://` — чтобы параллельная установка dev+prod не конфликтовала за одну схему (фильтры без `autoVerify`). При этом main-манифест несёт `slovo-propovedi-dev` в отдельном VIEW + DEFAULT + BROWSABLE-фильтре (плагин `plugins/withDevClientScheme.ts`): Expo CLI читает схему dev-client только из главного манифеста, а per-flavor остаётся разведённым по VIEW-фильтрам. Чтобы dev-схема не «протекла» в prod, prod-флейворный манифест добавляет фильтр-близнец main-фильтра с `tools:node="remove"` на `<data>`: merger схлопывает фильтры с одинаковой сигнатурой action/category/data, remove срабатывает внутри слитого фильтра и убирает `<data>` — остаётся инертный VIEW-фильтр без data (VIEW без data не матчит ни одного URI). VIEW-фильтр prod'а с `slovo-propovedi` не задет. В том же prod source-set лежит и https App Links-фильтр: dev-сборка домен не заявляет и в выборе приложения не участвует. Флейвор `tv` (отдельное приложение `ru.slovopropovedi.tv`, см. [tv-navigation.md](./tv-navigation.md)) наследует `slovo-propovedi` из main и так же вычищает dev-схему, но https App Links НЕ заявляет; на устройстве с установленными телефонным и TV приложением `slovo-propovedi://` неоднозначна — Android покажет диалог выбора (известное ограничение, см. [debt.md](../debt.md)).

## Конфиг: `plugins/flavorManifests.ts`

```typescript
import { buildProdFlavorManifest } from './flavorManifests.ts'
import { ENV } from '../src/shared/config/env.ts'

const PROD_FLAVOR_MANIFEST = buildProdFlavorManifest(ENV.webHostname)
```

Хост берётся из обязательной `EXPO_PUBLIC_WEB_HOSTNAME` (zod в `src/shared/config/env.ts`, без значения по умолчанию — при незаданной переменной prebuild падает fail-fast). Относительный импорт с явным `.ts` обязателен: evaluator конфига Expo не разрешает ни tsconfig-алиасы, ни расширение-less спецификаторы (см. `plugins/withAndroidFlavors.ts`). CI инжектит env и в prebuild-, и в gradle-шаг `release.yml`.

После `npx expo prebuild --platform android` (что при изменении config-плагинов делать обязательно, см. [../BUILD-LOCAL.md](../BUILD-LOCAL.md) → «Prebuild и config-плагины») фильтр появляется **только** в `android/app/src/prod/AndroidManifest.xml`, а в общем `src/main` его нет:

```xml
<intent-filter android:autoVerify="true">
  <action android:name="android.intent.action.VIEW"/>
  <category android:name="android.intent.category.DEFAULT"/>
  <category android:name="android.intent.category.BROWSABLE"/>
  <data android:scheme="https" android:host="app.slovo-propovedi.ru" android:path="/listen"/>
  <data android:scheme="https" android:host="app.slovo-propovedi.ru" android:path="/listen/playlist"/>
  <data android:scheme="https" android:host="app.slovo-propovedi.ru" android:path="/listen/preacher-playlist"/>
</intent-filter>
```

Почему не в `app.config.ts`: `android.intentFilters` попадает в общий `src/main` и достаётся **обоим** флейворам, из-за чего dev-сборка (`ru.slovopropovedi.dev`) конкурировала с prod за один домен. Теперь https-фильтр объявлен prod-флейвором, и prod — единственный verified-обработчик.

## Почему точные `path`, а не `pathPrefix`

Пути объявлены **точно** (`path`), а не префиксом (`pathPrefix`) — заявка покрывает ровно три маршрута:

- `/listen` — таб «Слушать» (`app/(tabs)/listen/index.tsx` → `ListenScreen`);
- `/listen/playlist` — экран плейлиста (`app/(tabs)/listen/playlist.tsx` → `PlaylistScreen`), id приходит в query (`?playlist=<uuid>`);
- `/listen/preacher-playlist` — страница проповедника-плейлиста (`app/(tabs)/listen/preacher-playlist.tsx` → `PreacherPlaylistScreen`), основной параметр — `?preacher=<UUID>`, legacy `?artist=<имя>` (фолбэк по точному совпадению имени); разделяемая ссылка строится `buildPreacherPlaylistShareUrl` в прежнем формате `?artist=…` (`${ENV.webUrl}/listen/preacher-playlist?artist=<encodeURIComponent(artist)>`, см. [screens/preacher-playlist.md](../screens/preacher-playlist.md));
- **`/search` — web-only, в Android-заявку НЕ входит**: на Android ссылка `/search…` остаётся в браузере. Это отдельный маршрут «Поиск» (`app/(tabs)/search/index.tsx` → `SearchTabScreen`), зарегистрированный в таб-навигаторе без слота в нижней панели (открывается пилюлей с лупой); на web принимает `?search=<q>` — глубокая ссылка наполняет запрос **и видимое поле** через тот же канал, что и ввод (`typeSearchInput`: канонический `searchQueryAtom` + внешний запрос ввода для поля), поэтому страница стартует как после набора (подсказки/выдача, без отправки; синхронизация `useSearchUrlSync`, вызов из `SearchTabScreen`). Внешний параметр применяется на открытии и при изменении, пока поле пустое или не в фокусе; набранный в сфокусированном поле текст не перетирается. Зеркало `?search=` на текущем маршруте debounced, а его эхо не перезапускает сид (см. [screens/search.md](../screens/search.md)).

**Query-строка в сравнении путей не участвует** — `/listen/playlist?playlist=<uuid>` матчится по `path`, а сам параметр expo-router передаёт в `useLocalSearchParams`; то же верно для `/listen?sermon=<uuid>` (см. «Ссылка на проповедь»).

Приложение **само делится плейлистами этой же ссылкой**: кнопка «Поделиться плейлистом» в верхней панели экрана плейлиста открывает модалку `PlaylistShareModal` с QR-кодом (кодирует только ссылку) и двумя строками — **«Отправить ссылку»** (системный шаринг; на web показывается только при наличии Web Share API) и **«Копировать ссылку»** (показывается всегда; копирует в буфер с тостом «Ссылка скопирована»). Для серверного плейлиста ссылка не изменилась — `https://<webHostname>/listen/playlist?playlist=<id>` (`src/pages/playlist/lib/buildPlaylistShareUrl.ts`); web-семантика системного шаринга по-прежнему в `src/shared/lib/shareLink.web.ts` (при наличии API — `navigator.share`, иначе внутренний фолбэк на копирование, недостижимый из модалки: строка «Отправить ссылку» в этом случае не рендерится). Модалка закрывается крестиком «Закрыть» в шапке (как `Escape`/фон) и открывается с фокусом на «Копировать ссылку» (`initialFocusRef` на TV, `focusDomNode` на web; кольцо — только при клавиатурной модальности). Если ссылка длиннее 1000 символов, QR-карточка скрывается (код в неё не поместился бы). Кнопка неактивна, пока плейлист не загружен (id не UUID). Получатель по клику проходит ровно тот же App Links-перехват, что и любой внешний диплинк (при незаданном id — сетевой резолв плейлиста, см. [screens/playlist.md](../screens/playlist.md)). Страница проповедника-плейлиста делится той же кнопкой/модалкой ссылкой `${ENV.webUrl}/listen/preacher-playlist?artist=<encodeURIComponent(artist)>` (`buildPreacherPlaylistShareUrl`, переданная в `PlaylistShareButton` как `buildShareUrl`); её ссылка также открывается через App Links.

**Локальные (пользовательские) плейлисты** делятся inline-ссылкой без сервера: `https://<webHostname>/listen/playlist?custom&title=<title>&sermons=<payload>` (`buildCustomPlaylistShareUrl` → `buildCustomPlaylistSearchParams`; `custom` — голый маркер, не key/value). Идентификаторы проповедей **упакованы** в один base64url-параметр `sermons` (`packSermonIds`/`unpackSermonIds`, байтовый кодек `shared/lib/base64Url`): каждый UUID → 16 сырых байт (снять дефисы, hex-decode), байты склеены и закодированы unpadded-base64url. Это сжимает ссылку (~22 символа на проповедь) и убирает «простыню» UUID из query. Если хотя бы один id не UUID (для серверных проповедей не случается), сборка оставляет читаемый csv-фолбэк, а парсер принимает **обе** формы: сначала пробует распаковать base64url (URL-safe алфавит, после декода длина кратна 16), иначе читает csv. Лимит — 200 id (`MAX_CUSTOM_PLAYLIST_SERMONS`, ~4.4 КБ на query в пределах ~8 КБ бюджета URL); ссылка с большим числом id недействительна. Получатель импортирует её хуком `useCustomPlaylistImport` (`src/pages/playlist/lib/`): параметр `custom` **имеет приоритет над `playlist`** (пока он есть, `playlist` для резолва игнорируется), перед созданием ожидается гидратация `myPlaylistsAtom` (`loadMyPlaylists`). `deriveCustomPlaylistId` детерминированно хеширует title и **упорядоченный** список `sermonIds` (два прогона FNV-1a → `custom-<16 hex>`, без крипто-зависимостей — Hermes их не несёт) и служит производным id нового плейлиста. Дедуп идёт **по содержимому**: повторно открытая **неизменённая** ссылка (тот же title и тот же порядок `sermonIds`) переиспользует уже импортированный локальный плейлист, а переименованный/изменённый плейлист не перехватывает повторный клик — создаётся новый (при коллизии производного id `id` не передаётся, `createLocalPlaylist` генерирует uuid). **URL не переписывается**: `useCustomPlaylistImport` возвращает id импортированного плейлиста экрану, а `?custom&title=…&sermons=…` остаётся в адресной строке, чтобы пользователь мог скопировать шареную ссылку. Reload/холодный старт по `?playlist=custom-…` резолвит плейлист из `myPlaylistsAtom`, который маршрут плейлиста гидратирует при монтировании (`loadMyPlaylists`); `notFound` подавлен, пока `myPlaylistsLoadedAtom` не поднят. Недействительная ссылка (в т.ч. превышение лимита) — тост «Ссылка на плейлист недействительна» и очистка `custom`.

Всё, что не совпадает точно, **остаётся в браузере** (веб-SPA открывается как раньше):

- `/listen/playlist-list` — список плейлистов **не заявлен**: экран резолвит раздел по id из секций/кэша, сетевого резолва по id нет → открытие извне показало бы пустой экран. Расширение заявки — отдельная процедура (см. ниже);
- опечатки и прочие маршруты (`/listenXYZ`, `/settings`, `/read` и т.п.) — тоже в браузере, потому что матчинг точный.

## Ссылка на проповедь

Одиночную проповедь делят ссылкой `https://<webHostname>/listen?sermon=<uuid>` — её строит `buildSermonShareUrl` (`src/shared/lib/sermonShare.ts`, id проходит `encodeURIComponent`), текст шаринга — `<название> — <url>`.

**Манифест и prebuild не меняются.** Нового маршрута нет: ссылка ведёт на уже заявленный точный путь `/listen`, а query-строка в сравнении путей не участвует (как и `?playlist=` у `/listen/playlist`). Поэтому правки `plugins/flavorManifests.ts`, `assetlinks.json` и `npx expo prebuild` не нужны.

**Потребитель — страничный.** Параметр читает `useSermonLink` (`src/features/sermon-link`, вызов из `ListenScreen`), а не корневой layout: ссылка приходит обычным route-параметром на `/listen`, как и любая внутренняя навигация, а полноэкранный плеер и так живёт над табами. Хук берёт первый элемент массива из `useLocalSearchParams` и дедуплицирует обработку по `processedKeyRef`: один и тот же id обрабатывается один раз, ререндер его не переобрабатывает. Наружу хук отдаёт `{ dialog, picker }` — диалог замены и окно выбора плейлиста, оба рендерит `ListenScreen`.

Поток:

1. **Гейт UUID.** Невалидный id → тост «Ссылка на проповедь недействительна», параметр очищается, сеть не дёргается.
2. **Проповедь фетчится заранее.** `GET /sermons/{id}` (`sermonsApi.getSermons().sermonControllerFindOne`) и маппинг в домен выполняются **до** любого диалога: при сетевой ошибке, исключении или отсутствии `audioUrl` — тост «Не удалось открыть проповедь» и очистка параметра, пользователю не задаётся вопрос, который нельзя выполнить.
3. **Ничего не играет** → проповедь сразу стартует **без плейлиста** (синтетический контекст, см. [player.md](./player.md) → «Воспроизведение без плейлиста»), затем `openPlayerSheetAction`.
4. **Проповедь уже играет.** Та же — плеер просто разворачивается (`openPlayerSheetAction`), параметр очищается, при свежем маунте выполняется возврат. Другая — `ReplacePlaybackDialog` «Заменить текущее воспроизведение?»: карточка «заменить:» с текущей проповедью и карточка «на:» с новой (обложка, название и проповедник у обеих — `ReplaceSermonRow`); «Заменить» ведёт к выбору плейлиста, «Отмена» и тап по фону только очищают параметр, воспроизведение не трогается.
5. **Замена подтверждена** → открывается `SermonPlaylistPicker` («Выберите плейлист») для уже загруженной проповеди, а не немедленное воспроизведение: кандидаты — `collectSermonPlaylists` (серверные плейлисты проповеди, затем локальные, содержащие её, «Избранные» включительно), первая строка — «Слушать без плейлиста». Выбор строки играет проповедь в этом плейлисте, «Слушать без плейлиста» — без контекста. Backdrop пикера очищает параметр и воспроизведение не меняет.
6. **Старт проверяется по факту, затем плеер раскрывается.** Успех сверяется с `currentAudioAtom`: офлайн-guard выходит молча, не переключив трек, — тогда, как и при ошибке фетча, показывается тост «Не удалось открыть проповедь». При успехе — `openPlayerSheetAction`, после чего параметр очищается (`router.setParams({ sermon: undefined })`): перезагрузка и повторный рендер ссылку заново не проигрывают.

**Старт на web устойчив к autoplay-политике.** Если браузер отклонил `play()` (открытие по ссылке без жеста), отказ не оставляет вечный спиннер: `reportPlayError` снимает буферизацию, а спиннер тапабелен — повторный тап запускает воспроизведение (см. [web.md](./web.md) → «Плеер на web»).

**Возврат на предыдущий экран (restore).** Если параметр присутствует уже на первом рендере (ссылка создала этот вход на `/listen`) и `router.canGoBack()`, после разворота плеера выполняется `router.back()`: пользователь возвращается на свой экран, а плеер остаётся развёрнутым поверх. Если параметр пришёл на уже смонтированный `/listen` (переход внутри приложения), возврата нет.

**Долгий фетч не отменяется.** Цепочка продолжается, даже если пользователь ушёл с `/listen`: намерение владельца ссылки выполняется глобально — проповедь заиграет, плеер развернётся.

**Офлайн.** Открытие ссылки требует сети: проповедь сначала фетчится по id, поэтому тап по ссылке на закэшированную проповедь в офлайне даёт тост «Не удалось открыть проповедь», а не локальное воспроизведение. Фолбэк на офлайн-источник отложен — запись в [debt.md](../debt.md).

**Полноэкранный плеер над табами.** Развёрнутый плеер виден поверх всех табов, но перекрывается экранами корневого стека («История», «Офлайн», «Настройки») — это прежнее поведение плеера, не специфика ссылки.

Проверка на устройстве (ссылка идёт на уже заявленный `/listen`, отдельная верификация манифеста не нужна):

```bash
adb shell am start -a android.intent.action.VIEW \
  -d "https://app.slovo-propovedi.ru/listen?sermon=<uuid>"
```

Прогнать оба сценария: холодный старт (приложение открывается на `/listen`, плеер разворачивается на этой проповеди) и тёплый запуск поверх другого экрана (после разворота плеера приложение возвращается на этот экран). Повторный запуск ссылки при играющей **другой** проповеди должен показать диалог замены, а подтверждение — выбор плейлиста.

## Поведение незаявленных путей

- **Приложение установлено** — система сравнивает URL с заявленными путями: совпадение → открыть приложение (`launchMode="singleTask"`, холодный старт или поверх запущенного), несовпадение → открыть в браузере.
- **Кастомная схема** (`slovo-propovedi://<любой путь>`, dev `slovo-propovedi-dev://`) — всегда перехватывается приложением (per-flavor VIEW-фильтр без ограничения пути, см. выше) независимо от заявленных http-путей. Незнакомый путь открывается на собственном экране `+not-found` (`app/+not-found.tsx` → `src/pages/not-found`, см. [screens/not-found.md](../screens/not-found.md)) с заголовком «Страница не найдена», нераспознанным путём и кнопкой «На главный экран». Это также устраняет падение release-сборки: встроенный экран Unmatched из expo-router вызывал `Linking.createURL(pathname)` → `expo-linking`/`resolveScheme` бросал `Cannot make a deep link into a standalone app with no custom scheme defined` (в `app.config.ts` нет поля `scheme` — схемы per-flavor инжектит `plugins/withAndroidFlavors.ts`, см. выше). Свой `app/+not-found.tsx` заменяет системный маршрут (`getRoutesCore.js` → `appendNotFoundRoute`), `RootUnmatched` не монтируется, и единственный падающий `createURL`-call-site исчезает.
- **Приложение не установлено** — браузер открывает веб-SPA как обычно (`try_files`-фолбэк nginx отдаёт индекс).

## Порядок расширения заявки

Чтобы заявить новый маршрут (например `/listen/playlist-list`):

1. **Сначала** дать экрану сетевой резолв по id (по образцу `src/pages/playlist/lib/resolvePlaylistFromApi.ts` + трёхуровневый `usePlaylistById`) — иначе холодный старт по ссылке покажет заглушку «не найдено», пока секции не загрузил экран «Слушать»;
2. **Потом** добавить точный `path` в https-фильтр builder'а `buildProdFlavorManifest` в `plugins/flavorManifests.ts`;
3. Запустить `npx expo prebuild --platform android` (закоммитить regenerated `android/` в том же PR) и добавить/обновить проверки.

## Файл верификации: `public/.well-known/assetlinks.json`

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "ru.slovopropovedi",
      "sha256_cert_fingerprints": [
        "FA:C6:17:45:DC:09:03:78:6F:B9:ED:E6:2A:96:2B:39:9F:73:48:F0:BB:6F:89:9B:83:32:66:75:91:03:3B:9C",
        "43:F8:DF:03:9D:37:AD:E8:1A:17:B7:AE:8E:DF:8E:43:1C:7F:D8:7B:A1:60:FD:8C:09:C6:28:1A:54:70:6D:9B"
      ]
    }
  }
]
```

- один statement — prod-пакет `ru.slovopropovedi` (dev-пакет `ru.slovopropovedi.dev` удалён: dev-сборка больше не заявляет https-домен). Statement содержит **два** отпечатка — debug и release, поэтому верификацию проходят и prodDebug (debug-подпись), и релизные сборки;
- **debug** — `FA:C6:17:45:DC:09:03:78:6F:B9:ED:E6:2A:96:2B:39:9F:73:48:F0:BB:6F:89:9B:83:32:66:75:91:03:3B:9C` — SHA256 `android/app/debug.keystore` (alias `androiddebugkey`); им подписан prodDebug и подписывались ранние release-сборки (см. [../BUILD-LOCAL.md](../BUILD-LOCAL.md) → «Android Release Build»). Сохранён, чтобы уже установленные сборки не потеряли верификацию;
- **release** — `43:F8:DF:03:9D:37:AD:E8:1A:17:B7:AE:8E:DF:8E:43:1C:7F:D8:7B:A1:60:FD:8C:09:C6:28:1A:54:70:6D:9B` — SHA256 release-ключа (сгенерирован 2026-10-05, alias `slovo-propovedi`; см. [../BUILD-LOCAL.md](../BUILD-LOCAL.md) → «Signing for Production»);
- лежит в `public/`, поэтому `yarn web:build` (`expo export -p web`) копирует его в `dist/.well-known/assetlinks.json` автоматически.

**Правило обновления при смене ключа подписи:** при генерации нового ключа — **добавить** его SHA256 **вторым (следующим) элементом** массива `sha256_cert_fingerprints` (Android допускает несколько отпечатков) и передеплоить веб. Не заменять — иначе установленные ранее сборки перестанут верифицироваться. Одновременно добавить новый отпечаток в переменную организации `APK_SIGNER_SHA256` (через запятую, 64 hex без двоеточий): по ней release-workflow проверяет подпись собранного APK, а landing — подпись публикуемого APK (см. [../BUILD-LOCAL.md](../BUILD-LOCAL.md) → «CI secrets»). Debug-отпечаток удалять только после того, как сборки на нём окончательно выйдут из обращения.

## nginx: `/.well-known/`

Для верификации Google скачивает `https://app.slovo-propovedi.ru/.well-known/assetlinks.json`. В `nginx.conf` после блока `location ^~ /_expo/` добавлен:

```nginx
# Android App Links verification file: serve directly, no SPA fallback.
# ^~ is REQUIRED: the regex dot-deny rule (location ~ /\.) would otherwise
# win over a plain prefix location and return 403 for /.well-known/*.
location ^~ /.well-known/ {
    try_files $uri =404;
    default_type application/json;
}
```

**Почему `^~`:** ниже в конфиге есть regex-правило `location ~ /\. { deny all; }` (защита от листинга dot-файлов). Regex-локации выигрывают у обычных prefix-локаций независимо от порядка объявления — без `^~` запрос `/.well-known/assetlinks.json` попал бы в deny и вернул `403`. Модификатор `^~` отключает regex-поиск для этого префикса. `try_files $uri =404` отдаёт файл как есть (без SPA-фолбэка), `default_type application/json` — корректный Content-Type.

Локальная проверка деплоя: `yarn web:build` → `dist/.well-known/assetlinks.json` существует → `yarn web:preview` отдаёт его с `200` + `application/json`.

**Прод-деплой выполнен (2026-11-02)** — `scripts/vps-deploy-web.sh` запускается на VPS из Forgejo release-воркфлоу (общий флоу деплоя веб-приложения — [web.md](./web.md) → «Деплой»). **Проверка `/.well-known/` на проде пройдена (2026-11-02):** `assetlinks.json` отдаётся с `HTTP/2 200`, `content-type: application/json` (864 байта, `last-modified: 2026-11-01`, стандартные security-заголовки nginx: CSP, HSTS, `x-content-type-options`), без редиректа. Воспроизвести:

```bash
curl -sI https://app.slovo-propovedi.ru/.well-known/assetlinks.json   # 200, application/json, без редиректа
curl -sI https://app.slovo-propovedi.ru/.well-known/does-not-exist    # 404, НЕ 403
```

## Тестирование на устройстве (adb, Android 12+)

`pm get-app-links` доступен с Android 12 — тестировать на Android 12+.

```bash
# Статус верификации prod (минимум ~20с после установки — система проверяет в фоне):
adb shell pm get-app-links ru.slovopropovedi
# ожидаем: app.slovo-propovedi.ru: verified
# dev-флейвор https-домен не заявляет:
adb shell pm get-app-links ru.slovopropovedi.dev
# ожидаем: домен отсутствует (фильтра нет)
```

Если статус `legacy_failure` (например, переустановка/очистка данных раньше, чем система успела проверить) — форсировать перепроверку:

```bash
adb shell pm verify-app-links --re-verify ru.slovopropovedi
```

Открытие ссылки (имитация клика из браузера):

```bash
adb shell am start -a android.intent.action.VIEW -c android.intent.category.BROWSABLE \
  -d "https://app.slovo-propovedi.ru/listen/playlist?playlist=<uuid>"
```

Нюансы прогона:

- **Холодный старт** — чистый сценарий «только что установили и кликнули ссылку»: `adb shell pm clear ru.slovopropovedi` (после clear при необходимости повторить `verify-app-links --re-verify`), затем `am start` извне;
- **Тёплый старт** — приложение уже запущено: `am start` пушит экран плейлиста поверх текущего экрана.

## Ограничения

- **URL, набранный вручную в адресной строке браузера, НИКОГДА не открывает приложение** — это поведение платформы: App Links работают только по клику на ссылку (из другого приложения/поиска), а не из адресной строки.
- **Expo Go не поддерживает App Links** — проверять только по локальным сборкам (`yarn build-local-debug:android` и prod-вариант).
- **dev-флейвор `ru.slovopropovedi.dev`** https-домен **не заявляет** (фильтр объявлен только prod-флейвором, см. выше), поэтому в выборе приложения при параллельной установке dev + prod участвует только prod. Кастомные схемы по-прежнему per-flavor.
- **Android < 12** — `pm get-app-links` недоступен; верификацию наблюдать по факту открытия ссылки.
- Верификация происходит при **установке** обновления приложения: после смены подписи/assetlinks.json нужно переустановить (или `pm clear`) и подождать ≥20с; `--re-verify` форсирует.

### Android: гонка 150 мс при холодном старте (safety net)

Expo-router на Android резолвит launch intent через `Linking.getInitialURL()`, обёрнутый в `Promise.race` с жёстким таймаутом **150 мс** (`node_modules/expo-router/build/fork/useLinking.native.js` → `getInitialURLWithTimeout`). На медленном холодном старте (первый запуск после обновления APK) нативная сторона не успевает ответить за это окно → роутер откатывается на корневой URL, приложение оказывается на `/listen` (через `app/index.tsx` → `<Redirect href='/listen' />`), и диплинк молча теряется. **iOS не затронут** — там `ExpoLinking.getLinkingURL()` синхронный; **тёплые ссылки** приходят через url-events и тоже работают как раньше.

Safety net от приложения: `src/shared/routing/useColdStartLinkRecovery.ts` (вызывается из `app/_RootLayout.tsx`). Только на Android, через `RECOVERY_DELAY_MS = 1000` мс после маунта хук повторно читает launch intent (`Linking.getInitialURL()` — без таймаута; на Android отдаёт исходный intent в любой момент), парсит путь (`extractLaunchPath`, `src/shared/routing/launchPath.ts`) и делает `router.push`, если приложение всё ещё на корневом фолбэке (`/` или `/listen`) и путь отличается (`shouldAttemptRecovery`). На один launch — одна попытка (module-level guard переживает remount/Fast Refresh); корректно обработанная expo-router ссылка и ручная навигация не перехватываются. Хук удаляется после устранения гонки в апстриме — см. [debt.md](../debt.md) → Navigation.

## Задел iOS (не реализовано)

Краткий план на будущее (iOS App Links / Universal Links):

- `app.config.ts` → `ios.associatedDomains: ['applinks:app.slovo-propovedi.ru']`;
- файл `/.well-known/apple-app-site-association` (AASA) — нужен Apple Team ID и `appIDs` вида `<TEAMID>.ru.slovopropovedi`, path-паттерны для заявленных маршрутов;
- Apple кеширует AASA ~24ч, перечитывает при update-install — итерация медленная;
- Expo Go не поддерживает Universal Links (тестировать по локальным сборкам);
- нюанс: тап по ссылке того же домена в Safari iOS может не открывать приложение — возможный обход через поддомен `go.<domain>` для внешних ссылок.

## Связанные документы

- [navigation.md](./navigation.md) — маршруты, на которые ведут App Links
- [player.md](./player.md) — воспроизведение без плейлиста (синтетический контекст) и разворот плеера
- [web.md](./web.md) — веб-платформа и деплой (`yarn web:build`, `nginx.conf`); SPA-фолбэк
- [../screens/playlist.md](../screens/playlist.md) — трёхуровневый резолв плейлиста (секции → кэш → `GET /playlists/{id}`)
- [../contracts/rest-api.md](../contracts/rest-api.md) — сетевая часть резолва (`playlistControllerFindOne`)
- [../BUILD-LOCAL.md](../BUILD-LOCAL.md) — prebuild, подпись (debug.keystore), flavors dev/prod/tv
