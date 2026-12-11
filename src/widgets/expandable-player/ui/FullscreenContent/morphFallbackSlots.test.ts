import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { getMorphFallbackSlots } from './morphFallbackSlots'
import { playerLateralGutterEdge } from './playerLateralGutter'
import { PLAYLIST_COMPACT_COVER_SIZE } from './PlaylistInlineView.styles'

const INSETS = { left: 10, right: 0, top: 0 }

describe('getMorphFallbackSlots', () => {
  test('mirrors the centered 62% cover square of the middle area', () => {
    expect(getMorphFallbackSlots({ height: 600, width: 400 }, INSETS).cover).toEqual({
      left: 76,
      size: 248,
      top: 176,
    })
  })

  test('caps the cover square at the desktop artwork width', () => {
    expect(getMorphFallbackSlots({ height: 600, width: 1000 }, INSETS).cover).toEqual({
      left: 260,
      size: 480,
      top: 60,
    })
  })

  test('mirrors the compact square below the top-corner chrome', () => {
    expect(getMorphFallbackSlots({ height: 600, width: 400 }, INSETS).list).toEqual({
      left: playerLateralGutterEdge(INSETS.left),
      size: PLAYLIST_COMPACT_COVER_SIZE,
      top: INDENTS.low + MIN_TOUCH_TARGET + INDENTS.low,
    })
  })
})
