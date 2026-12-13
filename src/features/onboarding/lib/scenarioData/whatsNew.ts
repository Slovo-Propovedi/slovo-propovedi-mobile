import { type OnboardingScenario } from '../scenarios'

// The steps themselves are the content version of «Что нового»: the auto-show gate
// compares their fingerprint, and a release without user-visible novelties ships none.
// A notable release swaps these cards for its own novelties — old steps are dropped,
// not accumulated; several features of one release simply add another card. This
// release ships keyboard navigation (sliders and lists on web/desktop, plus hardware
// keyboards on Android), remote control on Android TV, keyboard/remote search on the
// playlist page, seeking from the focused fullscreen progress bar, and remote Back
// collapsing the fullscreen player. The tour opens with a plain intro card; the slider
// card spotlights the sections block on the listen screen, while the list, TV, search,
// progress-bar and Back cards carry no target (those surfaces expose no stable target
// id) and inherit that route.
export const whatsNewScenario: OnboardingScenario = {
  description: 'Новинки этого релиза',
  icon: 'gift-outline',
  id: 'whatsNew',
  steps: [
    {
      text: 'В этом релизе приложением можно управлять без мыши и касаний: слайдеры и списки листаются с клавиатуры на web и десктопе, а на Android TV всё делает пульт.',
      title: 'Клавиатура и пульт',
    },
    {
      route: '/listen',
      targetId: 'listen.sections',
      text: 'Tab переводит фокус с заголовка подборки на первую карточку и уводит дальше за слайдер. Стрелки водят фокус по карточкам, а ряд подкручивается, лишь когда карточка пересекает середину экрана, — крайние не дёргаются. Так же работает Bluetooth-клавиатура на Android.',
      title: 'Слайдеры с клавиатуры',
    },
    {
      text: 'Tab входит в список проповедей, ↑↓ выделяют строку, а затем её меню «⋯», Enter открывает проповедь, Tab выводит из списка. Enter на строке теперь срабатывает и без мыши.',
      title: 'Списки с клавиатуры',
    },
    {
      text: 'На телевизоре список открывается кнопкой «Ок» и закрывается «Назад», стрелки водят по строкам. Подсказка внизу списка показывает доступную кнопку: «Ок — открыть» или «Назад — выйти из списка».',
      title: 'Пульт на Android TV',
    },
    {
      text: 'Поиск в плейлисте открывается без мыши: Tab приводит фокус к невидимой кнопке на месте пилюли, и лупа проявляется только под фокусом. «Ок» или Enter раскрывают поле с курсором, а Escape или «Назад» сворачивают поиск и возвращают фокус списку.',
      title: 'Поиск с клавиатуры',
    },
    {
      text: 'В полноэкранном плеере полоса прогресса — тоже точка фокуса: стрелки и лево/право пульта перематывают на ±10 секунд, а удержание дольше полусекунды продолжает перемотку с ускорением — как долгое нажатие на кнопки перемотки.',
      title: 'Перемотка с пульта',
    },
    {
      text: 'Кнопка «Назад» на пульте и телефоне сворачивает полноэкранный плеер, даже если он открыт поверх плейлиста или поиска: слои плеера срабатывают раньше истории маршрутов — так же, как Escape на web.',
      title: 'Назад сворачивает плеер',
    },
  ],
  title: 'Что нового',
}
