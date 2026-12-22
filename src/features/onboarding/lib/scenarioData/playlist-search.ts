import { type OnboardingScenario } from '../scenarios'

const SEARCH_FIELD_TARGET_ID = 'playlist.search-field'

export const playlistSearchScenario: OnboardingScenario = {
  description: 'Поиск по плейлисту всегда под рукой',
  icon: 'search-outline',
  id: 'playlist-search',
  screens: ['/listen/playlist'],
  skipIf: platform => !platform.isNonTouch,
  steps: [
    {
      route: '/listen/playlist',
      skipIfMissing: true,
      targetId: SEARCH_FIELD_TARGET_ID,
      text: 'Поиск по плейлисту всегда виден над обложкой — не нужно потягивать список, чтобы его раскрыть. Введите название или проповедника, и список отфильтруется на месте. На TV поле получает стартовый фокус экрана.',
      title: 'Поиск в плейлисте',
    },
  ],
  title: 'Поиск по плейлисту',
}
