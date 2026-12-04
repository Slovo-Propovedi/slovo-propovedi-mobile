import {
  clampPan,
  clampPanAxis,
  formatZoom,
  maxPanFor,
  stepZoomIndex,
  unzoomPoint,
  ZOOM_ISLAND_WIDTH,
  ZOOM_STEPS,
  zoomIslandLeft,
} from './samplingZoom'
import { panForThumbDrag, scrollThumbGeometry } from './scrollbarGeometry'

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

  test('undoes the pan offset before unzooming', () => {
    expect(unzoomPoint({ x: 175, y: 75 }, center, 2, { x: 20, y: -10 })).toEqual({
      x: 127.5,
      y: 67.5,
    })
  })

  test('ignores a non-positive scale', () => {
    expect(unzoomPoint({ x: 175, y: 75 }, center, 0)).toEqual({ x: 175, y: 75 })
  })
})

describe('pan bounds', () => {
  test('allows half of the scaled overflow in each direction', () => {
    expect(maxPanFor(200, 1)).toBe(0)
    expect(maxPanFor(200, 2)).toBe(100)
    expect(clampPanAxis(300, 200, 2)).toBe(100)
    expect(clampPanAxis(-300, 200, 2)).toBe(-100)
  })

  test('clamps both axes of a pan offset', () => {
    expect(clampPan({ x: 300, y: -10 }, 200, 100, 2)).toEqual({ x: 100, y: -10 })
  })
})

describe('scrollThumbGeometry', () => {
  test('fills the track and sits at the start when scrolling is impossible', () => {
    expect(scrollThumbGeometry(0, 200, 100, 1)).toEqual({ offset: 0, size: 100 })
  })

  test('shrinks to the visible share and centres at rest', () => {
    expect(scrollThumbGeometry(0, 200, 120, 2)).toEqual({ offset: 30, size: 60 })
  })

  test('reaches both track edges at the pan limits', () => {
    expect(scrollThumbGeometry(100, 200, 120, 2).offset).toBe(0)
    expect(scrollThumbGeometry(-100, 200, 120, 2).offset).toBe(60)
  })
})

describe('panForThumbDrag', () => {
  test('moves the view in the opposite direction and clamps', () => {
    expect(panForThumbDrag(0, 30, 200, 120, 2)).toBe(-100)
    expect(panForThumbDrag(0, -30, 200, 120, 2)).toBe(100)
    expect(panForThumbDrag(0, 5, 200, 120, 2)).toBe(-16.666666666666668)
  })

  test('ignores drags when scrolling is impossible', () => {
    expect(panForThumbDrag(0, 20, 200, 120, 1)).toBe(0)
    expect(panForThumbDrag(0, 20, 200, 0, 2)).toBe(0)
  })
})

describe('zoomIslandLeft', () => {
  test('centres the capsule and never goes negative', () => {
    expect(zoomIslandLeft(400)).toBe((400 - ZOOM_ISLAND_WIDTH) / 2)
    expect(zoomIslandLeft(80)).toBe(0)
  })
})
