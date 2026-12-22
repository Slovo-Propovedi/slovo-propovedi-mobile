import { type ArrowHintGroup } from '../../lib/arrow-group/arrowHint'
import { type KeyHint } from './KeyHintCapsule'

// Web keyboard hint wording per content region. Each pair mirrors the page's
// actual Tab exit and arrow chain while focus is inside the region.
export const LISTEN_SLIDER_HINTS: readonly KeyHint[] = [
  { action: 'к плееру', key: 'Tab' },
  { action: 'между слайдерами', key: '↑/↓' },
]

// A focused slider card also roves horizontally between the cards in its row;
// headers do not rove horizontally, so they show the base hints only.
export const LISTEN_SLIDER_CARD_HINTS: readonly KeyHint[] = [
  ...LISTEN_SLIDER_HINTS,
  { action: 'между карточками', key: '←/→' },
]

export const PLAYLIST_TRACK_HINTS: readonly KeyHint[] = [
  { action: 'к плееру', key: 'Tab' },
  { action: 'по списку', key: '↑/↓' },
]

// Stack pages outside the tab bar (history, offline): Tab leaves the list for
// the header back button, arrows rove the list itself.
export const BACK_LIST_HINTS: readonly KeyHint[] = [
  { action: 'к кнопке назад', key: 'Tab' },
  { action: 'по списку', key: '↑/↓' },
]

export const SEARCH_RESULT_HINTS: readonly KeyHint[] = [
  { action: 'к плееру', key: 'Tab' },
  { action: 'по результатам', key: '↑/↓' },
]

export const SEARCH_SUGGESTION_HINTS: readonly KeyHint[] = [
  { action: 'к плееру', key: 'Tab' },
  { action: 'по подсказкам', key: '↑/↓' },
]

export const SEARCH_SUGGESTION_AND_RESULT_HINTS: readonly KeyHint[] = [
  { action: 'к плееру', key: 'Tab' },
  { action: 'по подсказкам и результатам', key: '↑/↓' },
]

export const FULLSCREEN_QUEUE_HINTS: readonly KeyHint[] = [
  { action: 'выход из списка', key: 'Tab' },
  { action: 'по трекам', key: '↑/↓' },
]

// Per-element arrow-group hints: follow the focused member of an arrow-driven
// group (tab-bar buttons, mini-pill buttons) instead of the region. Sliders
// have no entry: their hint lives in the region chip and changes per target.
export const ARROW_HINT_PRESETS: Record<ArrowHintGroup, readonly KeyHint[]> = {
  pill: [{ action: 'по кнопкам', key: '←/→' }],
  tabbar: [{ action: 'по вкладкам', key: '←/→' }],
}
