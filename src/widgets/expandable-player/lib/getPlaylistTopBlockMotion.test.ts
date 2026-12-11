import {
  getPlaylistTopBlockMotion,
  isPlaylistTopBlockHidden,
  PLAYLIST_TOP_POINTER_HIDE_PROGRESS,
} from './getPlaylistTopBlockMotion'

const COMPACT_HEIGHT = 80
const VISIBLE = { compactOpacity: 1, overlayTranslateY: 0 }
const HIDDEN = { compactOpacity: 0, overlayTranslateY: -COMPACT_HEIGHT }

const expectMotion = (
  offset: number,
  expected: { compactOpacity: number; overlayTranslateY: number },
  compactRowHeight = COMPACT_HEIGHT,
) => {
  const motion = getPlaylistTopBlockMotion(offset, compactRowHeight)

  expect(motion.compactOpacity).toBeCloseTo(expected.compactOpacity, 5)
  expect(motion.overlayTranslateY).toBeCloseTo(expected.overlayTranslateY, 5)
}

describe('getPlaylistTopBlockMotion', () => {
  test('keeps the compact row fully visible at the list top', () => {
    expectMotion(0, VISIBLE)
  })

  test('clamps overscroll above the top to the visible pose', () => {
    expectMotion(-40, VISIBLE)
  })

  test('hides the row and lifts the overlay by the row height at full scroll', () => {
    expectMotion(COMPACT_HEIGHT, HIDDEN)
  })

  test('interpolates linearly with the scroll offset at the window midpoint', () => {
    expectMotion(COMPACT_HEIGHT / 2, {
      compactOpacity: 0.5,
      overlayTranslateY: -COMPACT_HEIGHT / 2,
    })
  })

  test('uses the measured row height as the natural window', () => {
    const tallerRow = 120

    expectMotion(
      tallerRow / 2,
      { compactOpacity: 0.5, overlayTranslateY: -tallerRow / 2 },
      tallerRow,
    )
    expectMotion(tallerRow, { compactOpacity: 0, overlayTranslateY: -tallerRow }, tallerRow)
  })

  test('clamps deep scrolls to the hidden pose', () => {
    expectMotion(5000, HIDDEN)
  })

  test('stays visible before the row height is measured', () => {
    expectMotion(200, VISIBLE, 0)
  })

  test('mirrors the pose when the list is scrolled back to the top', () => {
    const samples = [
      0,
      COMPACT_HEIGHT / 4,
      COMPACT_HEIGHT / 2,
      (COMPACT_HEIGHT * 3) / 4,
      COMPACT_HEIGHT,
    ]
    const ascending = samples.map(offset => getPlaylistTopBlockMotion(offset, COMPACT_HEIGHT))
    const descending = [...samples]
      .reverse()
      .map(offset => getPlaylistTopBlockMotion(offset, COMPACT_HEIGHT))
      .reverse()

    expect(descending).toEqual(ascending)
  })

  test('keeps the overlay in place when reduced motion disables the slide', () => {
    expect(getPlaylistTopBlockMotion(COMPACT_HEIGHT / 2, COMPACT_HEIGHT, true)).toEqual({
      compactOpacity: 0.5,
      overlayTranslateY: 0,
    })
    expect(getPlaylistTopBlockMotion(COMPACT_HEIGHT, COMPACT_HEIGHT, true)).toEqual({
      compactOpacity: 0,
      overlayTranslateY: 0,
    })
  })
})

describe('isPlaylistTopBlockHidden', () => {
  const GATE_OFFSET = COMPACT_HEIGHT * PLAYLIST_TOP_POINTER_HIDE_PROGRESS

  test('keeps the row touchable through the visible part of the window', () => {
    expect(isPlaylistTopBlockHidden(0, COMPACT_HEIGHT)).toBe(false)
    expect(isPlaylistTopBlockHidden(GATE_OFFSET - 1, COMPACT_HEIGHT)).toBe(false)
  })

  test('stops touches once the row is almost fully faded', () => {
    expect(isPlaylistTopBlockHidden(GATE_OFFSET, COMPACT_HEIGHT)).toBe(true)
    expect(isPlaylistTopBlockHidden(COMPACT_HEIGHT, COMPACT_HEIGHT)).toBe(true)
  })

  test('never reports hidden before the row height is measured', () => {
    expect(isPlaylistTopBlockHidden(1000, 0)).toBe(false)
  })
})
