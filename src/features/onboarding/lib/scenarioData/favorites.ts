import { type OnboardingScenario } from '../scenarios'

const ROW_FAVORITE_TARGET_ID = 'playlist.row-favorite'

export const favoritesScenario: OnboardingScenario = {
  description: 'Сердечко добавляет проповедь в «Избранные»',
  icon: 'heart-outline',
  id: 'favorites',
  screens: ['/listen/playlist'],
  steps: [
    {
      text: 'В меню строки есть пункт избранного — он добавляет проповедь в «Избранные», ваш личный список, который всегда под рукой. Нажмите «Далее».',
      title: 'Избранное',
    },
    {
      tapActionId: 'open-playlist-row-menu',
      tapTargetId: 'playlist.first-row',
      targetId: 'playlist.first-row',
      text: 'Открываем меню первой строки…',
      title: 'Меню строки',
    },
    {
      skipIfMissing: true,
      targetId: ROW_FAVORITE_TARGET_ID,
      text: 'Пункт «Добавить в избранное» добавляет проповедь в «Избранные», «Удалить из избранного» — убирает её оттуда.',
      title: 'Избранное в меню',
    },
    {
      text: '«Избранные» — обычный плейлист в разделе «Мои плейлисты»: его можно слушать, как любой другой.',
      title: 'Где искать',
    },
  ],
  title: 'Избранное',
}
