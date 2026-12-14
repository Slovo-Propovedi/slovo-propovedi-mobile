import { type OnboardingScenario } from '../scenarios'

// The steps themselves are the content version of «Что нового»: the auto-show gate
// compares their fingerprint, and a release without user-visible novelties ships none.
// A notable release swaps these cards for its own novelties — old steps are dropped,
// not accumulated; several features of one release simply add another card. This
// release ships the TV app identity split: Android TV is a separate application
// (`ru.slovopropovedi.tv`) that installs beside the old universal build. The single
// card carries no route or target — both platforms see it, and the split is visible
// in the launcher, not on a specific screen.
export const whatsNewScenario: OnboardingScenario = {
  description: 'Новинки этого релиза',
  icon: 'gift-outline',
  id: 'whatsNew',
  steps: [
    {
      text: 'Приложение теперь доступно и для Android TV отдельным приложением (ru.slovopropovedi.tv); при обновлении со старой универсальной установки TV-версия установится рядом — старую можно удалить.',
      title: 'Отдельное приложение для TV',
    },
  ],
  title: 'Что нового',
}
