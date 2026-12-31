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
      text: 'Очередь воспроизведения открывается панелью справа: обложка и управление сдвигаются влево, а интерфейс на широких экранах становится компактнее.',
      title: 'Плеер для больших экранов',
    },
    {
      text: 'Меню обновились — новый вид с плитками быстрых действий и плавные анимации открытия и закрытия.',
      title: 'Новое меню',
    },
  ],
  title: 'Что нового',
}
