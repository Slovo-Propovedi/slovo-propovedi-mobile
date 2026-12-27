import { type OnboardingScenario } from '../scenarios'

// The steps themselves are the content version of «Что нового»: the auto-show gate
// compares their fingerprint, and a release without user-visible novelties ships none.
// A notable release swaps these cards for its own novelties — old steps are dropped,
// not accumulated; several features of one release simply add another card.
// Plain cards carry no target and no route: they show wherever the user is, with no
// navigation (a route to a playlist would need an id and land on the not-found screen).
export const whatsNewScenario: OnboardingScenario = {
  description: 'Новинки этого релиза',
  icon: 'gift-outline',
  id: 'whatsNew',
  steps: [
    {
      text: 'В конце плейлиста теперь есть сводка: сколько в нём проповедей и на сколько времени, плюс проповедники плейлиста.',
      title: 'Сводка в конце плейлиста',
    },
    {
      text: 'Круглые карточки проповедников в конце плейлиста; заголовок блока открывает их полный список.',
      title: 'Проповедники в этом плейлисте',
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
