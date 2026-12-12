import {
  getPlaylistTopBlockMotion,
  isPlaylistTopBlockHidden,
  PLAYLIST_TOP_POINTER_HIDE_PROGRESS,
} from './getPlaylistTopBlockMotion'

const COMPACT_HEIGHT = 80
const VISIBLE = { compactTranslateY: 0, overlayTranslateY: 0 }
const HIDDEN = { compactTranslateY: -COMPACT_HEIGHT, overlayTranslateY: -COMPACT_HEIGHT }

const expectMotion = (
  offset: number,
  expected: { compactTranslateY: number; overlayTranslateY: number },
  compactRowHeight = COMPACT_HEIGHT,
) => {
  const motion = getPlaylistTopBlockMotion(offset, compactRowHeight)

  expect(motion.compactTranslateY).toBeCloseTo(expected.compactTranslateY, 5)
  expect(motion.overlayTranslateY).toBeCloseTo(expected.overlayTranslateY, 5)
}

describe('getPlaylistTopBlockMotion', () => {
  test('keeps both blocks at rest at the list top', () => {
    expectMotion(0, VISIBLE)
  })

  test('clamps overscroll above the top to the rest pose', () => {
    expectMotion(-40, VISIBLE)
  })

  test('rides the scroll 1:1 before the row leaves', () => {
    expectMotion(COMPACT_HEIGHT / 4, {
      compactTranslateY: -COMPACT_HEIGHT / 4,
      overlayTranslateY: -COMPACT_HEIGHT / 4,
    })
    expectMotion(COMPACT_HEIGHT / 2, {
      compactTranslateY: -COMPACT_HEIGHT / 2,
      overlayTranslateY: -COMPACT_HEIGHT / 2,
    })
  })

  test('parks both blocks one row height up at full scroll', () => {
    expectMotion(COMPACT_HEIGHT, HIDDEN)
  })

  test('uses the measured row height as the natural window', () => {
    const tallerRow = 120

    expectMotion(tallerRow / 2, { compactTranslateY: -60, overlayTranslateY: -60 }, tallerRow)
    expectMotion(
      tallerRow,
      { compactTranslateY: -tallerRow, overlayTranslateY: -tallerRow },
      tallerRow,
    )
  })

  test('clamps deep scrolls to the hidden pose', () => {
    expectMotion(5000, HIDDEN)
  })

  test('stays at rest before the row height is measured', () => {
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
})

describe('isPlaylistTopBlockHidden', () => {
  const GATE_OFFSET = COMPACT_HEIGHT * PLAYLIST_TOP_POINTER_HIDE_PROGRESS

  test('keeps the row touchable through the visible part of the window', () => {
    expect(isPlaylistTopBlockHidden(0, COMPACT_HEIGHT)).toBe(false)
    expect(isPlaylistTopBlockHidden(GATE_OFFSET - 1, COMPACT_HEIGHT)).toBe(false)
  })

  test('stops touches once the row is almost fully scrolled away', () => {
    expect(isPlaylistTopBlockHidden(GATE_OFFSET, COMPACT_HEIGHT)).toBe(true)
    expect(isPlaylistTopBlockHidden(COMPACT_HEIGHT, COMPACT_HEIGHT)).toBe(true)
  })

  test('never reports hidden before the row height is measured', () => {
    expect(isPlaylistTopBlockHidden(1000, 0)).toBe(false)
  })
})
