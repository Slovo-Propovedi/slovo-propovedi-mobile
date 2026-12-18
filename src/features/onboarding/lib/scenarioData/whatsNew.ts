import { type OnboardingScenario } from '../scenarios'

// The steps themselves are the content version of «Что нового»: the auto-show gate
// compares their fingerprint, and a release without user-visible novelties ships none.
// A notable release swaps these cards for its own novelties — old steps are dropped,
// not accumulated; several features of one release simply add another card. This
// release ships the TV app identity split, the TV screensaver (our splash instead
// of the stock system screensaver, plus the screen saver picker entry in settings)
// and the TV refresh button in the Listen top actions.
// The cards carry no route or target — both platforms see them, and the split,
// the screensaver and the refresh button are TV-specific.
export const whatsNewScenario: OnboardingScenario = {
  description: 'Новинки этого релиза',
  icon: 'gift-outline',
  id: 'whatsNew',
  steps: [
    {
      text: 'Приложение теперь доступно и для Android TV отдельным приложением (ru.slovopropovedi.tv); при обновлении со старой универсальной установки TV-версия установится рядом — старую можно удалить.',
      title: 'Отдельное приложение для TV',
    },
    {
      text: 'На Android TV во время простоя теперь показывается сплэш приложения вместо системной заставки, а в настройках появился пункт «Заставка экрана» для выбора заставки в системе.',
      title: 'Заставка экрана на TV',
    },
    {
      text: 'На Android TV на экране «Слушать» появилась кнопка «Обновить» в верхнем правом углу — она запускает то же обновление ленты, что и потягивание экрана на телефоне.',
      title: 'Кнопка «Обновить» на TV',
    },
  ],
  title: 'Что нового',
}
