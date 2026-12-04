import { islandDodgeTargets, zoomIslandDodgeX } from './samplingDodge'

const MARGIN = 16
const ISLAND = { height: 56, left: 120, top: 728, width: 160 }
const TOP_ISLAND = { height: 56, left: 120, top: 16, width: 120 }
const SCREEN_WIDTH = 400
const OVER_TOP_ISLAND = { x: 150, y: 40 }
const OVER_ZOOM_ISLAND = { x: 200, y: 750 }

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

const targetsAt = (point: { x: number; y: number }, overImage: boolean) =>
  islandDodgeTargets(point.x, point.y, overImage, TOP_ISLAND, ISLAND, SCREEN_WIDTH, MARGIN)

describe('islandDodgeTargets', () => {
  test('dodges each island only while the finger is over the image and that island', () => {
    expect(targetsAt(OVER_TOP_ISLAND, true)).toEqual({ top: 1, zoom: 0 })
    expect(targetsAt(OVER_ZOOM_ISLAND, true)).toEqual({
      top: 0,
      zoom: zoomIslandDodgeX(OVER_ZOOM_ISLAND.x, ISLAND, SCREEN_WIDTH, MARGIN),
    })
  })

  test('keeps both islands home while the finger is over the backdrop', () => {
    expect(targetsAt(OVER_TOP_ISLAND, false)).toEqual({ top: 0, zoom: 0 })
    expect(targetsAt(OVER_ZOOM_ISLAND, false)).toEqual({ top: 0, zoom: 0 })
  })

  test('keeps both islands home when the finger is on the image but off the islands', () => {
    expect(targetsAt({ x: 20, y: 200 }, true)).toEqual({ top: 0, zoom: 0 })
  })
})
