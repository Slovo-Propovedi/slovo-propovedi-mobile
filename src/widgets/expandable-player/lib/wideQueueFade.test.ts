import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { PLAYER_ROWS_GAP } from '../ui/FullscreenContent/expandedControlsStyles'
import {
  getWideHistoryListBottomPadding,
  getWideQueueFadeEndInset,
  getWideQueueFadeTopInset,
  getWideQueueListBottomPadding,
  WIDE_QUEUE_FADE_HEIGHT,
} from './wideQueueFade'

describe('wide queue fade geometry', () => {
  test('keeps the fade band short and tunable at 32dp', () => {
    expect(WIDE_QUEUE_FADE_HEIGHT).toBe(32)
  })

  test('ends the fade exactly at the bottom of the transport row', () => {
    const bottomPadding = 12

    expect(getWideQueueFadeEndInset(bottomPadding)).toBe(
      bottomPadding + MIN_TOUCH_TARGET + PLAYER_ROWS_GAP,
    )
    expect(getWideQueueFadeEndInset(20) - getWideQueueFadeEndInset(12)).toBe(8)
  })

  test('starts the fade band one fade height above the transport row bottom', () => {
    const bottomPadding = 12

    expect(getWideQueueFadeTopInset(bottomPadding)).toBe(
      getWideQueueFadeEndInset(bottomPadding) + WIDE_QUEUE_FADE_HEIGHT,
    )
  })

  test('extends the wide list bottom air past the fade so the last row clears it', () => {
    const bottomPadding = 12
    const fadeTop = getWideQueueFadeTopInset(bottomPadding)

    expect(getWideQueueListBottomPadding(bottomPadding)).toBe(fadeTop + INDENTS.medium)
    expect(getWideQueueListBottomPadding(bottomPadding)).toBeGreaterThan(fadeTop)
  })

  test('gives the inverted history list just enough bottom air above the fade band', () => {
    const bottomPadding = 12
    const fadeTop = getWideQueueFadeTopInset(bottomPadding)
    const historyAir = getWideHistoryListBottomPadding(bottomPadding)

    expect(historyAir).toBe(fadeTop + INDENTS.low)
    expect(historyAir).toBeGreaterThanOrEqual(fadeTop)
    expect(historyAir).toBeLessThan(getWideQueueListBottomPadding(bottomPadding))
  })
})
