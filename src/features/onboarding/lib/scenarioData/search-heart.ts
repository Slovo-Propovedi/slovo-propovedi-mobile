import { type OnboardingScenario } from '../scenarios'

const HEART_TARGET_ID = 'search-results.first-sermon-favorite'

export const searchHeartScenario: OnboardingScenario = {
  description: 'Избранное с клавиатуры и пульта',
  icon: 'heart-outline',
  id: 'search-heart',
  screens: ['/search'],
  skipIf: platform => !platform.isNonTouch,
  steps: [
    {
      actionOnEnterId: 'type-search-query',
      interactive: true,
      route: '/search',
      text: 'Вводим запрос, например «лицемерие»…',
      title: 'Поиск и избранное',
    },
    {
      actionOnEnterId: 'submit-search-query',
      targetId: 'search-results.group-sermons',
      text: 'Результаты поиска разложены по вкладкам; под вкладкой «Проповеди» — строки проповедей.',
      title: 'Результаты поиска',
    },
    {
      targetId: HEART_TARGET_ID,
      text: 'Стрелками пройдите по строке: строка → «⋯» → ♥ — сердечко третья остановка. На TV сначала нажмите OK, чтобы войти в список, затем стрелками дойдите до сердечка и нажмите OK, чтобы добавить проповедь в избранное. На web — стрелки и Enter/клик.',
      title: 'Сердечко в строке',
    },
  ],
  title: 'Сердечко в результатах поиска',
}
