# Quickstart: Итоги плейлиста и проповедники

## Предпосылки

- Worktree `playlist-preachers` (ветка `feat/playlist-preachers`), `yarn install` выполнен.
- Обновлённый OpenAPI (`slovo-propovedi-docs/openAPI.yaml`), `yarn api:generate` в мобильном, `npm run gen:schemas` в бэкенде.
- Бэкенд-миграция `020_add_sermon_duration.sql` применена к dev-БД.

## Автоматические проверки (целевые, во время имплементации)

```bash
yarn test --watch=false src/shared/lib/pluralize.test.ts
yarn test --watch=false src/shared/lib/durationText.test.ts
yarn test --watch=false src/entities/sermon/lib/preacherDisplay.test.ts
yarn test --watch=false src/pages/playlist/lib/playlistSummary.test.ts
yarn test --watch=false src/pages/playlist/ui/PlaylistSummaryFooter.test.tsx
yarn test --watch=false src/shared/ui/slider/slider.test.tsx
```

## Ручная проверка (dev-сервер пользователя)

1. Открыть плейлист с ≥1 проповедью, прокрутить до конца: черта → «N проповедей[, X часов Y минут]» → слайдер проповедников; отступ до таббара/миниплеера сохранён.
2. Плейлист, где длительность заполнена не у всех → без временной части; у всех → «X часов Y минут»; проверить формы: «1 проповедь», «2 проповеди», «5 проповедей», «2 часа 5 минут», «2 часа».
3. Круглые карточки: «Вовк Андрей Александрович» → «Вовк А.А»; инициалы в круге; слайдер прокручивается при >N карточках; светлая и тёмная темы.
4. Тап по заголовку → список проповедников; тап по карточке/строке → страница проповедника: полное имя в заголовке, брендированная заглушка в хиро, нет блока проповедников и кнопок между заголовком и описанием; тап по проповеди → стандартная модалка.
5. Шаринг: ссылка `${webUrl}/listen/preacher-playlist?artist=…` открывает страницу (web + приложение через App Links — после пересборки).
6. Платформы/ввод: телефон / веб-десктоп / веб-мобильный / ТВ; тач / Tab / D-пульт (фокус, порядок, Back). ТВ — после установки релиза.
