# Страница проповедника-плейлиста

**Маршрут:** `/listen/preacher-playlist?artist=<имя проповедника>` (стек «Слушать») и зеркало `/search/preacher-playlist?artist=<имя проповедника>` (стек поиска)
**Файлы:** `app/(tabs)/listen/preacher-playlist.tsx` и `app/(tabs)/search/preacher-playlist.tsx` → `export { PreacherPlaylistScreen as default }` из `pages/preacher-playlist` (`src/pages/preacher-playlist/ui/PreacherPlaylistScreen.tsx`; загрузочная шапка со скелетами — `ui/PreacherPlaylistLoadingView.tsx`, футер догрузки при прокрутке — `ui/PreacherPlaylistLoadingFooter.tsx`; данные — `lib/usePreacherPlaylistSource.ts`, обвязка контента — `lib/usePreacherPlaylistContent.ts`, ссылка шаринга — `lib/buildPreacherPlaylistShareUrl.ts`)
**Статус:** готов

## Что делает

Страница одного проповедника, повторяющая [экран плейлиста](./playlist.md): переиспользует `PlaylistScreenContent`/`PlaylistTrackList` и общие хуки плейлиста (hero-обложка со сворачивающейся шапкой, список проповедей с прогрессом/кэшем/избранным, поиск по списку, меню шапки, контекстное меню строк, добавление в плейлист, офлайн/кэш) поверх **виртуального плейлиста** `preacher:<artist>` из всех проповедей этого проповедника. Отличия от страницы плейлиста:

- заголовок — полное имя проповедника (`title = artist`) показывается в hero под обложкой; нативная шапка стека прозрачная и без заголовка — только кнопка «Назад»;
- обложка — брендовая заглушка (`artwork: null` → `CoverImage` рисует `IMAGE_PLACEHOLDER` на `BRAND_COLOR`, как у проповедей/плейлистов без обложки);
- между заголовком и описанием нет кнопок hero-контролов (`isHeroControlsHidden`): нет кнопок офлайн/play-пилюли/«Показать список проповедей»;
- в конце списка нет сводного блока «Итоги плейлиста» и блока «Проповедники в этом плейлисте» (`isSummaryFooterHidden`; нижний отступ-резерв списка сохраняется);
- меню шапки без публикации/очистки/удаления: виртуальный плейлист `preacher:<artist>` не входит в «Мои плейлисты» (`useIsLocalPlaylist` → false), поэтому `canPublish`/`canClear`/`canDelete` ложны и карандаш редактирования скрыт; офлайн-пункты, «Добавить все проповеди в плейлист» и пункты истории остаются;
- шаринг страницы: `buildPreacherPlaylistShareUrl` → `${ENV.webUrl}/listen/preacher-playlist?artist=<encodeURIComponent(artist)>` (кнопка «Поделиться» в правом острове открывает общую QR/шеринг-модалку); билдер передаётся только когда виртуальный плейлист разрешён и загрузка завершена — пока страница грузится или проповедник не найден, кнопка неактивна.

## Что показывается

- Hero-шапка: заголовок — полное имя, описание отсутствует (у виртуального плейлиста нет `description`), обложка — брендовая заглушка; размытие/градиент/фейд-полоса, отступы и поведение при потягивании — как на экране плейлиста.
- Список проповедей (`PlaylistTrackList`, `PlaylistTrackItem`) и пилюля поиска по списку — как на экране плейлиста; пустой список — стандартное «Этот плейлист пустой», при активном фильтре — «Ничего не найдено».
- Hero-контролы скрыты (см. выше); сводного блока и слайдера проповедников нет.
- Шапка: на телефоне — прозрачная нативная шапка стека с левым островом «Назад» и правым островом (?, «Поделиться», меню); на широкой раскладке/desktop web/TV — плавающие острова (`PlaylistFloatingHeader`); стекло/инсеты — как на экране плейлиста.
- Нижний отступ списка (`bottomChromeHeight + INDENTS.low`), сворачивание нижнего бара и резерв под поиск — общие с экраном плейлиста.

## Откуда данные

- `artist` из `useLocalSearchParams<{ artist?: string }>()` валидируется `parseArtist` (`src/pages/preacher/lib/parseArtist.ts`): `trim`, непустая строка, ≤ 200 символов; невалидный/отсутствующий параметр → `EmptyState` «Проповедник не найден» без сетевых запросов.
- Виртуальный плейлист собирает `usePreacherPlaylistSource(artist)`: `{ id: 'preacher:<artist>', title: artist, artwork: null, sermons: items }`.
- Проповеди — общий источник страницы проповедника `usePreacherSermons(artist)` (`src/pages/preacher/lib/usePreacherSermons.ts`): курсорная пагинация `GET /sermons` (`sermonControllerFindAll({ search: artist, take: 20, cursor? })`), точная фильтрация по `artist` — клиентская (серверного фильтра по проповеднику нет); первая страница отдаётся сразу (`isLoading` — только пока она грузится), а следующая страница догружается по достижении конца списка (infinity-scroll: `onEndReached` у `PlaylistTrackList` → `loadMore`, пока `hasMore` и не идёт загрузка; `isLoadingMore`) и сливается в список. При ошибке страницы — `reportError('Не удалось загрузить проповеди проповедника')`: ошибка первой страницы даёт пустой список, ошибка догрузки оставляет уже загруженные проповеди; следующее достижение конца списка повторяет запрос.
- `usePreacherPlaylistContent` переиспользует хуки экрана плейлиста (`useArtworkPalette`, `usePlaylistSearchScreen`, `usePlaylistTrackActions`, `usePlaylistAddToPlaylist`, `usePlaylistHeaderChrome` и т.д.); палитра — брендовая (`artwork: null`/`cover` отсутствует), `buildShareUrl` — `buildPreacherPlaylistShareUrl`, но передаётся в `usePlaylistHeaderChrome` только при разрешённом (`resolvedPlaylist !== undefined`) и не загружающемся плейлисте, иначе `undefined` и шаринг недоступен.
- Загрузка: страница рисуется мгновенно — hero-шапка и заголовок видны сразу; пока грузится первая страница, под hero показываются 6 строк скелетона `TracksListSkeleton` (`PreacherPlaylistLoadingView`); следующие страницы догружаются по достижении конца списка (infinity-scroll) с маленьким индикатором внизу (`PreacherPlaylistLoadingFooter`); список проповедей виртуализирован (`Animated.FlatList` с существующим тюнингом).

## Куда можно перейти

- Тап по проповеди — стандартное действие строки страницы плейлиста (`usePlayNewSermon({ playlist, sermon })`, запуск в плеере и полноэкранный плеер); контекст-меню строки (избранное, «Добавить в плейлист», история, офлайн) и модалка добавления в плейлист — общие.
- «?» в правом острове — онбординг/обзор возможностей; «Поделиться» — QR/шеринг-модалка со ссылкой на страницу проповедника (`${ENV.webUrl}/listen/preacher-playlist?artist=<encoded>`); меню (⋮) — доступные пункты без publish/clear/delete.
- «Назад» → предыдущий экран стека (фолбэк `/listen` или `/search`).
- App Links: путь `/listen/preacher-playlist` добавлен в `plugins/flavorManifests.ts` (prod-манифест `android/app/src/prod/AndroidManifest.xml` сгенерирован prebuild'ом), ссылка `https://app.slovo-propovedi.ru/listen/preacher-playlist?artist=...` открывает страницу в prod-приложении; для проверки нужна сборка/установка релиза пользователем (`yarn run:android`). См. [../features/deep-links.md](../features/deep-links.md).

## Состояния

- Загрузка: hero и заголовок видны сразу; пока грузится первая страница — 6 строк `TracksListSkeleton` под hero; следующая страница догружается по достижении конца списка (infinity-scroll) с маленьким индикатором внизу (`PreacherPlaylistLoadingFooter`); список виртуализирован (`Animated.FlatList`).
- Пусто: пустой список — «Этот плейлист пустой» (при фильтре — «Ничего не найдено»).
- Невалидный параметр `artist`: `EmptyState` «Проповедник не найден».
- Ошибка: первая страница — `reportError`, пустой список; догрузка — `reportError`, остаётся уже загруженный список (следующее достижение конца списка повторяет запрос, отдельной кнопки повтора на странице нет).
- Офлайн: отдельного кэша у источника проповедника нет (как у [preacher.md](./preacher.md)); офлайн-кэш скачанных проповедей и их проигрывание — как на странице плейлиста.
- TV/Tab: общая модель плейлиста; детальный порядок фокуса на TV — проверить на устройстве после установки релиза.

## Связанные документы

- [playlist.md](./playlist.md) — базовый экран и общие детали
- [playlist-preachers.md](./playlist-preachers.md) — список проповедников плейлиста
- [preacher.md](./preacher.md) — исходный экран «Проповеди проповедника» и его источник данных
- [../features/navigation.md](../features/navigation.md) — маршруты и параметры
- [../features/deep-links.md](../features/deep-links.md) — App Links и шаринг
- [../contracts/rest-api.md](../contracts/rest-api.md) — `GET /sermons` и пагинация
