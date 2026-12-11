import { type OnboardingScenario } from '../scenarios'

// The steps themselves are the content version of «Что нового»: the auto-show gate
// compares their fingerprint, and a release without user-visible novelties ships none.
// A notable release swaps these cards for its own novelties — old steps are dropped,
// not accumulated; several features of one release simply add another card. This
// release ships the inline playlist view and the scroll-driven header hide.
// Announcement cards carry no route or transition, so the deck starts on any screen
// and never navigates.
export const whatsNewScenario: OnboardingScenario = {
  description: 'Новинки этого релиза',
  icon: 'gift-outline',
  id: 'whatsNew',
  steps: [
    {
      text: 'Очередь теперь открывается прямо в полноэкранном плеере, без нижней шторки: сверху — компактная обложка с сердечком и плюсиком, ниже — название плейлиста с меню и список проповедей.',
      title: 'Плейлист в плеере',
    },
    {
      text: 'При прокрутке списка верхний блок с обложкой и шапкой плейлиста плавно скрывается — остаются только проповеди и нижние кнопки. Вернитесь к началу списка, и он появится снова.',
      title: 'Шапка прячется при прокрутке',
    },
    {
      text: 'Кнопка-список в широкой мини-пилюле теперь разворачивает плеер сразу с открытым плейлистом: повтор, кнопка плейлиста и меню проповеди остаются внизу.',
      title: 'Очередь из мини-плеера',
    },
  ],
  title: 'Что нового',
}
