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
      text: 'Подсказки проповедников в поиске теперь показывают аватарку или фирменную заглушку и ФИО; тап по подсказке сразу открывает страницу проповедника.',
      title: 'Подсказки проповедников в поиске',
    },
    {
      text: 'В результатах поиска группа «Проповедники» показывает проповедников с аватарками и ФИО; тап открывает страницу проповедника.',
      title: 'Проповедники в результатах поиска',
    },
  ],
  title: 'Что нового',
}
