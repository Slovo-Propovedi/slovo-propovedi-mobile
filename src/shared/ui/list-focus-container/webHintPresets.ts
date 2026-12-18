import { type KeyHint } from './KeyHintChip'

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
