import { getMiniArtworkCenterXOffset, getMiniArtworkSize } from './miniArtworkSlot'
import {
  MINI_ARTWORK_SIZE,
  MINI_CONTENT_SIDE_INSET,
  MINI_WIDE_ARTWORK_SIZE,
  MINI_WIDE_CONTROL_GAP,
} from './miniStyles'
import {
  MINI_WIDE_ACTION_BOX_SIZE,
  MINI_WIDE_TRACK_INFO_INSET,
  MINI_WIDE_TRANSPORT_WIDTH,
} from './miniWideStyles'

describe('mini artwork slot geometry', () => {
  test('compact: the artwork is the left inset plus half its own size', () => {
    expect(getMiniArtworkSize(false)).toBe(MINI_ARTWORK_SIZE)
    expect(getMiniArtworkCenterXOffset(false)).toBe(MINI_CONTENT_SIDE_INSET + MINI_ARTWORK_SIZE / 2)
    expect(getMiniArtworkCenterXOffset(false)).toBe(34)
  })

  test('wide: the centre is sourced from the exported wide toolbar constants', () => {
    const expectedCenter =
      MINI_CONTENT_SIDE_INSET +
      MINI_WIDE_ACTION_BOX_SIZE +
      MINI_WIDE_CONTROL_GAP +
      MINI_WIDE_TRANSPORT_WIDTH +
      MINI_WIDE_CONTROL_GAP +
      MINI_WIDE_ACTION_BOX_SIZE +
      MINI_WIDE_CONTROL_GAP +
      MINI_WIDE_TRACK_INFO_INSET +
      MINI_WIDE_ARTWORK_SIZE / 2

    expect(expectedCenter).toBe(284)
    expect(getMiniArtworkSize(true)).toBe(MINI_WIDE_ARTWORK_SIZE)
    expect(getMiniArtworkCenterXOffset(true)).toBe(expectedCenter)
  })
})
