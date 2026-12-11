import {
  getPlaylistTopBlockMotion,
  isPlaylistTopBlockHidden,
  PLAYLIST_TOP_HIDE_DISTANCE,
  PLAYLIST_TOP_HIDE_LIFT,
  PLAYLIST_TOP_HIDE_START,
} from './getPlaylistTopBlockMotion'

const FULLY_HIDDEN_AT = PLAYLIST_TOP_HIDE_START + PLAYLIST_TOP_HIDE_DISTANCE
const VISIBLE = { opacity: 1, translateY: 0 }
const HIDDEN = { opacity: 0, translateY: -PLAYLIST_TOP_HIDE_LIFT }

const expectMotion = (offset: number, expected: { opacity: number; translateY: number }) => {
  const motion = getPlaylistTopBlockMotion(offset)

  expect(motion.opacity).toBeCloseTo(expected.opacity, 5)
  expect(motion.translateY).toBeCloseTo(expected.translateY, 5)
}

describe('getPlaylistTopBlockMotion', () => {
  test('keeps the top block fully visible at the list top', () => {
    expectMotion(0, VISIBLE)
  })

  test('clamps overscroll above the top to the visible pose', () => {
    expectMotion(-40, VISIBLE)
  })

  test('keeps the block visible until the hide threshold is crossed', () => {
    expectMotion(PLAYLIST_TOP_HIDE_START, VISIBLE)
  })

  test('interpolates opacity and the upward lift halfway through the fade window', () => {
    expectMotion(PLAYLIST_TOP_HIDE_START + PLAYLIST_TOP_HIDE_DISTANCE / 2, {
      opacity: 0.5,
      translateY: -PLAYLIST_TOP_HIDE_LIFT / 2,
    })
  })

  test('fully hides and lifts the block one fade window past the threshold', () => {
    expectMotion(FULLY_HIDDEN_AT, HIDDEN)
  })

  test('clamps deep scrolls to the hidden pose', () => {
    expectMotion(5000, HIDDEN)
  })

  test('mirrors the fade when the list is scrolled back to the top', () => {
    const samples = [
      0,
      PLAYLIST_TOP_HIDE_START / 2,
      PLAYLIST_TOP_HIDE_START,
      PLAYLIST_TOP_HIDE_START + PLAYLIST_TOP_HIDE_DISTANCE / 2,
      FULLY_HIDDEN_AT,
    ]
    const descending = [...samples].reverse().map(getPlaylistTopBlockMotion).reverse()

    expect(descending).toEqual(samples.map(getPlaylistTopBlockMotion))
  })

  test('reports hidden only past the fade window', () => {
    expect(isPlaylistTopBlockHidden(FULLY_HIDDEN_AT - 1)).toBe(false)
    expect(isPlaylistTopBlockHidden(FULLY_HIDDEN_AT)).toBe(true)
  })
})
