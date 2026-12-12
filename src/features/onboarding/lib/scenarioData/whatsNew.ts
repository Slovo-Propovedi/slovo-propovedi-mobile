import { type OnboardingScenario } from '../scenarios'

// The steps themselves are the content version of «Что нового»: the auto-show gate
// compares their fingerprint, and a release without user-visible novelties ships none.
// A notable release swaps these cards for its own novelties — old steps are dropped,
// not accumulated; several features of one release simply add another card. This
// release ships the inline playlist queue, its scroll-driven header hide, the
// progress-bar polish, the actions-row repeat/menu placement, the shared synced
// marquee, and the compact fullscreen cover with its unclipped subtitle.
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
      text: 'Кнопка-список в широкой мини-пилюле разворачивает плеер сразу с открытым плейлистом; в нижнем ряду кнопка плейлиста возвращает к обложке.',
      title: 'Очередь из мини-плеера',
    },
    {
      text: 'Время переехало под шкалу прогресса: слева прошедшее время, справа вся длительность. Тап по левой метке показывает оставшееся время, а бегунка больше нет — тяните прямо по шкале.',
      title: 'Время под шкалой',
    },
    {
      text: 'Повтор и меню проповеди вернулись во второй ряд и встали колонками под транспортом: повтор — под «назад», кнопка плейлиста — под «играть», меню — под «вперёд».',
      title: 'Повтор и меню',
    },
    {
      text: 'Длинные название и подзаголовок в мини-плеере, в шапке очереди и на обложке полноэкранного плеера прокручиваются синхронно и плавно растворяются у правого края.',
      title: 'Синхронная маркиза',
    },
    {
      text: 'Обложка на полноэкранном плеере стала компактнее (62% ширины), а подзаголовок под ней больше не обрезается.',
      title: 'Компактная обложка',
    },
  ],
  title: 'Что нового',
}
