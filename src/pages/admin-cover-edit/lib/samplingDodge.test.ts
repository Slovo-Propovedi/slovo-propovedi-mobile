import { zoomIslandDodgeX } from './samplingDodge'

const MARGIN = 16
const ISLAND = { height: 56, left: 120, top: 728, width: 160 }

describe('zoomIslandDodgeX', () => {
  test('slides right when the finger is on the left side of the screen', () => {
    // Finger x=150, island home 120..280: the right gap (250) is larger.
    expect(zoomIslandDodgeX(150, ISLAND, 400, MARGIN)).toBe(46)
  })

  test('slides left when the finger is on the right side of the screen', () => {
    // Finger x=250: the left gap (250) wins, clearing the finger on its left.
    expect(zoomIslandDodgeX(250, ISLAND, 400, MARGIN)).toBe(-46)
  })

  test('clamps the island inside the screen on a narrow viewport', () => {
    // Home 20..180 on a 200 screen: only the 4 pt to the margin remains.
    expect(zoomIslandDodgeX(100, { ...ISLAND, left: 20 }, 200, MARGIN)).toBe(-4)
  })

  test('never overlaps the finger when there is room to clear it', () => {
    const fingerX = 250
    const translatedLeft = ISLAND.left + zoomIslandDodgeX(fingerX, ISLAND, 400, MARGIN)

    expect(translatedLeft + ISLAND.width).toBeLessThanOrEqual(fingerX - MARGIN)
  })
})
