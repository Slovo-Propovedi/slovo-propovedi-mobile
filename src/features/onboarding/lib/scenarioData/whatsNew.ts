import { type OnboardingScenario } from '../scenarios'

// The steps themselves are the content version of «Что нового»: the auto-show gate
// compares their fingerprint, and a release without user-visible novelties ships none.
// A notable release swaps these cards for its own novelties — old steps are dropped,
// not accumulated; several features of one release simply add another card. This
// release ships keyboard navigation (sliders and lists on web/desktop, plus hardware
// keyboards on Android) and remote control on Android TV. The tour opens with a plain
// intro card; the slider card spotlights the sections block on the listen screen, while
// the list and TV cards carry no target (those surfaces expose no stable target id)
// and inherit that route.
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
  ],
  title: 'Что нового',
}
