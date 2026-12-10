import { type OnboardingScenario } from '../scenarios'

// The steps themselves are the content version of «Что нового»: the auto-show gate
// compares their fingerprint, and a release without user-visible novelties ships none.
// A notable release swaps these cards for its own novelties — old steps are dropped,
// not accumulated; several features of one release simply add another card. This
// release ships single-sermon playback and sharing. Announcement cards carry no route
// or transition, so the deck starts on any screen and never navigates; the last card
// spotlights the player menu's share item (and degrades to a centred text card when
// the menu is not open, so the card is still readable).
export const whatsNewScenario: OnboardingScenario = {
  description: 'Новинки этого релиза',
  icon: 'gift-outline',
  id: 'whatsNew',
  steps: [
    {
      text: 'Ссылка вида /listen?sermon=<id> открывает одиночную проповедь сразу в полноэкранном плеере — даже если до этого ничего не играло. Если играет другая проповедь, приложение предложит заменить воспроизведение; после открытия можно вернуться на прежний экран, а плеер останется развёрнутым.',
      title: 'Проповедь по ссылке',
    },
    {
      text: 'В окне выбора плейлиста появилась первая строка «Слушать без плейлиста»: проповедь играет сама по себе, без очереди. Окно открывается уже при одном плейлисте с этой проповедью — можно выбрать плейлист или запустить проповедь отдельно.',
      title: 'Слушать без плейлиста',
    },
    {
      targetId: 'player-fullscreen.menu-share',
      text: 'В меню плеера появился пункт «Поделиться проповедью»: QR-код ссылки, «Отправить ссылку» и «Копировать ссылку» на одиночную проповедь. Тот же пункт есть в меню ⋯ каждой строки списка.',
      title: 'Поделиться проповедью',
    },
  ],
  title: 'Что нового',
}
