# Quickstart: Сущность Проповедник

## Автоматические проверки (во время имплементации — targeted)

```bash
yarn test --watch=false src/entities/preacher/
yarn test --watch=false src/entities/playlist/ src/entities/section/
yarn test --watch=false src/pages/admin-preachers/
yarn test --watch=false src/pages/preacher-playlist/
yarn test --watch=false src/features/sermon-search/ src/pages/search/
yarn test --watch=false src/pages/playlist/ui/PlaylistSummaryFooter.test.tsx
```

## Ручная проверка (dev-сервер пользователя; нужен задеплоенный бэкенд с preacher-эндпоинтами)

1. Серверный плейлист: сводка из API-агрегатов (длительность + проповедники); локальный плейлист — клиентский расчёт работает как прежде.
2. Админка → «Проповедники»: каталог (заглушки/аватарки + ФИО, поиск), создание, переименование, смена аватарки, удаление.
3. Форма проповеди: выбор проповедников → `preacherIds` в запросе; при редактировании — предзаполнены.
4. Поиск: подсказки проповедников с аватарками → тап открывает страницу по uuid; результаты группы «Проповедники» с картинками → тап аналогично.
5. Страница проповедника: мгновенный рендер (hero + скелетоны), infinity-scroll, контент по uuid; из локального плейлиста — artist-резолв работает.
6. Платформы: телефон / веб / ТВ (фокус на новых экранах админки и списках) — ТВ после установки релиза.
