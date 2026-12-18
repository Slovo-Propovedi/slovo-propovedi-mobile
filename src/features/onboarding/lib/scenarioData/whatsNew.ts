import { type OnboardingScenario } from '../scenarios'

// The steps themselves are the content version of «Что нового»: the auto-show gate
// compares their fingerprint, and a release without user-visible novelties ships none.
// A notable release swaps these cards for its own novelties — old steps are dropped,
// not accumulated; several features of one release simply add another card. This
// unreleased cycle ships only the TV refresh button in the Listen top actions.
// The cards carry no route or target — both platforms see them.
export const whatsNewScenario: OnboardingScenario = {
  description: 'Новинки этого релиза',
  icon: 'gift-outline',
  id: 'whatsNew',
  steps: [
    {
      text: 'На Android TV на экране «Слушать» появилась кнопка «Обновить» в верхнем правом углу — она запускает то же обновление ленты, что и потягивание экрана на телефоне.',
      title: 'Кнопка «Обновить» на TV',
    },
  ],
  title: 'Что нового',
}
