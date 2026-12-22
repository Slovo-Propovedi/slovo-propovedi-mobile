import { type OnboardingScenario } from '../scenarios'

const MINI_EXPAND_TARGET_ID = 'player.mini-expand'
const COLLAPSE_TARGET_ID = 'player-fullscreen.collapse'

export const playerChevronsScenario: OnboardingScenario = {
  description: 'Развернуть и свернуть плеер без свайпа',
  icon: 'chevron-up-circle-outline',
  id: 'player-chevrons',
  screens: ['/listen'],
  skipIf: platform => !platform.isNonTouch,
  steps: [
    {
      route: '/listen',
      tapTargetId: 'tab.listen',
      targetId: 'listen.sections',
      text: 'Выберите проповедь — она начнёт играть, и у мини-плеера появятся стрелки разворота и сворачивания.',
      title: 'Стрелки плеера',
      waitFor: 'sermonSelected',
    },
    {
      targetId: MINI_EXPAND_TARGET_ID,
      text: 'Стрелка вверх «Развернуть плеер» на мини-пилюле открывает полноэкранный плеер. На клавиатуре или пульте дойдите до неё стрелками (на TV сначала нажмите OK на пилюле) и нажмите Enter/OK.',
      title: 'Развернуть плеер',
    },
    {
      tapActionId: 'expand-player',
      tapTargetId: MINI_EXPAND_TARGET_ID,
      targetId: MINI_EXPAND_TARGET_ID,
      text: 'Разворачиваем плеер…',
      title: 'Полноэкранный плеер',
    },
    {
      targetId: COLLAPSE_TARGET_ID,
      text: 'Стрелка вниз «Свернуть плеер» в левом верхнем углу возвращает мини-пилюлю — как Escape и аппаратный Back. На TV нажмите OK на стрелке.',
      title: 'Свернуть плеер',
    },
  ],
  title: 'Стрелки плеера',
}
