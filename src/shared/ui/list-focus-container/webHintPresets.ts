import { type ArrowHintGroup } from '../../lib/arrow-group/arrowHint'
import { type KeyHint } from './KeyHintCapsule'

// Web keyboard hint wording per content region. Each pair mirrors the page's
// actual Tab exit and arrow chain while focus is inside the region.
export const LISTEN_SLIDER_HINTS: readonly KeyHint[] = [
  { action: 'к плееру', key: 'Tab' },
  { action: 'между слайдерами', key: '↑/↓' },
]

export const PLAYLIST_TRACK_HINTS: readonly KeyHint[] = [
  { action: 'к плееру', key: 'Tab' },
  { action: 'по списку', key: '↑/↓' },
]

export const SEARCH_RESULT_HINTS: readonly KeyHint[] = [
  { action: 'к плееру', key: 'Tab' },
  { action: 'по результатам', key: '↑/↓' },
]

export const FULLSCREEN_QUEUE_HINTS: readonly KeyHint[] = [
  { action: 'выход из списка', key: 'Tab' },
  { action: 'по трекам', key: '↑/↓' },
]

// Per-element arrow-group hints: follow the focused member of an arrow-driven
// group (slider cards, tab-bar buttons, mini-pill buttons) instead of the
// region. They coexist with the region chips above.
export const ARROW_HINT_PRESETS: Record<ArrowHintGroup, readonly KeyHint[]> = {
  pill: [{ action: 'по кнопкам', key: '←/→' }],
  slider: [{ action: 'между слайдерами', key: '↑/↓' }],
  tabbar: [{ action: 'по вкладкам', key: '←/→' }],
}
