import { type OnboardingScenario } from '../scenarios'

// The steps themselves are the content version of «Что нового»: the auto-show gate
// compares their fingerprint, and a release without user-visible novelties ships none.
// A notable release swaps these cards for its own novelties — old steps are dropped,
// not accumulated; several features of one release simply add another card.
// The cards carry no route or target — they show on any screen. Non-touch novelties
// carry a platform predicate, so a touch device never counts them in the fingerprint.
export const whatsNewScenario: OnboardingScenario = {
  description: 'Новинки этого релиза',
  icon: 'gift-outline',
  id: 'whatsNew',
  steps: [
    {
      text: 'На Android TV на экране «Слушать» появилась кнопка «Обновить» в верхнем правом углу — она запускает то же обновление ленты, что и потягивание экрана на телефоне.',
      title: 'Кнопка «Обновить» на TV',
    },
    {
      skipIf: platform => !platform.isNonTouch,
      text: 'У мини-плеера появилась стрелка вверх «Развернуть плеер», а у полноэкранного плеера — стрелка вниз «Свернуть плеер» в левом верхнем углу: на клавиатуре и пульте обе доступны без свайпа и жеста.',
      title: 'Стрелки плеера',
    },
    {
      skipIf: platform => !platform.isNonTouch,
      text: 'В плейлисте поле поиска теперь всегда видно над обложкой — не нужно потягивать список, чтобы его раскрыть. Начните вводить запрос, и список отфильтруется на месте.',
      title: 'Поиск в плейлисте всегда виден',
    },
    {
      skipIf: platform => !platform.isNonTouch,
      text: 'В результатах поиска сердечко избранного стало третьей остановкой стрелок в строке: строка → «⋯» → ♥. Нажмите Enter/OK на сердечке, чтобы добавить проповедь в избранное.',
      title: 'Сердечко в стрелках строки',
    },
    {
      skipIf: platform => !platform.isNonTouch,
      text: 'В редакторе плейлиста drag-ручка теперь работает с клавиатуры и пульта: Enter или OK включает режим перетаскивания, ↑/↓ переставляют проповедь, Enter/Escape или «Назад» выходят. У каждой строки появилась корзина с подтверждением, а удаление плейлиста переехало в шапку рядом с галочкой сохранения.',
      title: 'Перестановка с клавиатуры',
    },
    {
      text: 'В полноэкранном плеере список плейлиста теперь показывает только продолжение: заголовок «Продолжение» с подписью «Из: …», а строки начинаются со следующей после текущей проповеди.',
      title: 'Очередь-продолжение',
    },
    {
      text: 'Потяните очередь вниз от верхней кромки — откроется история прослушивания с кнопкой «Очистить» (неактивна, пока история пуста). На клавиатуре и пульте в полосе «История» есть кнопка «Очередь», а на веб-странице истории колесо мыши переключает страницы у верхней кромки.',
      title: 'История в плеере',
    },
    {
      text: 'Обложка теперь одна на весь путь от мини-плеера до полного экрана: она поднимается вместе с листом и плавно перелетает в большой квадрат, а фон из размытия обложки проявляется без белой вспышки.',
      title: 'Плавный разворот плеера',
    },
  ],
  title: 'Что нового',
}
