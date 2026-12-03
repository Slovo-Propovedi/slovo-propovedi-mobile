import {
  formatZoom,
  stepZoomIndex,
  unzoomPoint,
  ZOOM_ISLAND_WIDTH,
  ZOOM_STEPS,
  zoomIslandLeft,
} from './samplingZoom'

describe('stepZoomIndex', () => {
  test('steps through the scale sequence and clamps at both ends', () => {
    expect(stepZoomIndex(0, 1)).toBe(1)
    expect(stepZoomIndex(1, 1)).toBe(2)
    expect(stepZoomIndex(ZOOM_STEPS.length - 1, 1)).toBe(ZOOM_STEPS.length - 1)
    expect(stepZoomIndex(2, -1)).toBe(1)
    expect(stepZoomIndex(0, -1)).toBe(0)
  })
})

describe('formatZoom', () => {
  test('spells integer and fractional scales', () => {
    expect(formatZoom(1)).toBe('1x')
    expect(formatZoom(1.5)).toBe('1.5x')
    expect(formatZoom(4)).toBe('4x')
  })
})

describe('unzoomPoint', () => {
  const center = { x: 100, y: 50 }

  test('leaves points untouched at 1×', () => {
    expect(unzoomPoint({ x: 175, y: 75 }, center, 1)).toEqual({ x: 175, y: 75 })
  })

  test('maps a scaled touch back towards the centre', () => {
    expect(unzoomPoint({ x: 175, y: 75 }, center, 2)).toEqual({ x: 137.5, y: 62.5 })
  })

  test('ignores a non-positive scale', () => {
    expect(unzoomPoint({ x: 175, y: 75 }, center, 0)).toEqual({ x: 175, y: 75 })
  })
})

describe('zoomIslandLeft', () => {
  test('centres the capsule and never goes negative', () => {
    expect(zoomIslandLeft(400)).toBe((400 - ZOOM_ISLAND_WIDTH) / 2)
    expect(zoomIslandLeft(80)).toBe(0)
  })
})
