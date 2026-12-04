import { previewScrollbarTrackRect } from './previewScrollbarTrack'
import { pointToImagePixel } from './samplingBuffer'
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
  zoomIslandRect,
} from './samplingZoom'
import {
  panForThumbDrag,
  SCROLLBAR_ISLAND_GAP,
  SCROLLBAR_MIN_THUMB,
  SCROLLBAR_SCREEN_INSET,
  SCROLLBAR_THICKNESS,
  scrollbarTrackRect,
  scrollThumbGeometry,
} from './scrollbarGeometry'
import { clampPanToViewport } from './useSamplingZoomControl'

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
  test('allows half of the scaled overflow over the screen', () => {
    expect(maxPanFor(200, 200, 1)).toBe(0)
    expect(maxPanFor(200, 200, 2)).toBe(100)
    expect(clampPanAxis(300, 200, 200, 2)).toBe(100)
    expect(clampPanAxis(-300, 200, 200, 2)).toBe(-100)
  })

  test('stays locked when the scaled image is smaller than the screen', () => {
    // A full-width strip band: 4× its height still cannot fill a portrait screen.
    expect(maxPanFor(40, 800, 4)).toBe(0)
    expect(clampPanAxis(120, 40, 800, 4)).toBe(0)
    expect(maxPanFor(200, 400, 2)).toBe(0)
  })

  test('clamps both axes against their own screen length', () => {
    expect(clampPan({ x: 300, y: -10 }, 200, 100, 200, 100, 2)).toEqual({ x: 100, y: -10 })
    expect(clampPan({ x: 300, y: 300 }, 200, 100, 400, 400, 2)).toEqual({ x: 0, y: 0 })
  })
})

describe('clampPanToViewport', () => {
  const content = { height: 100, left: 0, top: 0, width: 200 }
  const viewport = { height: 100, width: 200 }

  // Pins the pure math of the worklet the zoom animation completion calls on
  // the UI thread: a pan stranded past the limit is pulled back in, and 1×
  // (no overflow) collapses it to zero so sampling reads without a phantom
  // offset once the scrollbars unmount.
  test('collapses a stranded pan to zero once the zoom returns to 1×', () => {
    const clamped = clampPanToViewport({ x: 82, y: -40 }, content, viewport, 1)

    expect(clamped.x).toBeCloseTo(0)
    expect(clamped.y).toBeCloseTo(0)
  })

  test('clamps each axis to half the scaled overflow', () => {
    expect(clampPanToViewport({ x: 300, y: -300 }, content, viewport, 2)).toEqual({
      x: 100,
      y: -50,
    })
  })
})

describe('screen sampling mapping', () => {
  // 100×100 image inside a 200×100 screen: the 1× contain rect is x 50..150,
  // leaving letterbox strips on both sides.
  const geometry = { containerHeight: 100, containerWidth: 200, imageHeight: 100, imageWidth: 100 }
  const center = { x: 100, y: 50 }
  const sampleAt = (x: number, y: number, scale: number, pan = { x: 0, y: 0 }) =>
    pointToImagePixel(geometry, unzoomPoint({ x, y }, center, scale, pan))

  test('returns the contain-only mapping at 1×, letterbox included', () => {
    expect(sampleAt(0, 50, 1)).toBeNull()
    expect(sampleAt(199, 50, 1)).toBeNull()
    expect(sampleAt(100, 50, 1)).toEqual({ x: 50, y: 50 })
  })

  test('maps every screen point once the image covers the screen', () => {
    for (const [x, y] of [
      [0, 0],
      [199, 0],
      [0, 99],
      [199, 99],
      [100, 50],
    ])
      expect(sampleAt(x, y, 2)).not.toBeNull()
  })

  test('keeps the mapping valid at the pan extremes', () => {
    // 2× content is 200×200, so the vertical pan limit is 50.
    for (const panY of [-50, 50]) {
      expect(sampleAt(0, 0, 2, { x: 0, y: panY })).not.toBeNull()
      expect(sampleAt(199, 99, 2, { x: 0, y: panY })).not.toBeNull()
    }
  })
})

describe('zoomIslandRect', () => {
  test('derives the screen bounds from the bottom offset', () => {
    expect(zoomIslandRect(400, 800, 16)).toEqual({
      height: 56,
      left: 120,
      top: 728,
      width: ZOOM_ISLAND_WIDTH,
    })
  })
})

describe('scrollThumbGeometry', () => {
  test('fills the track when scrolling is impossible', () => {
    expect(scrollThumbGeometry(0, 200, 200, 100, 1)).toEqual({ offset: 0, size: 100 })
    // Scaled content still smaller than the screen (a strip band vertically).
    expect(scrollThumbGeometry(0, 40, 800, 100, 4)).toEqual({ offset: 0, size: 100 })
  })

  test('shrinks to the visible share and centres at rest', () => {
    expect(scrollThumbGeometry(0, 200, 200, 120, 2)).toEqual({ offset: 30, size: 60 })
    expect(scrollThumbGeometry(0, 200, 400, 120, 4)).toEqual({ offset: 30, size: 60 })
  })

  test('reaches both track edges at the pan limits', () => {
    expect(scrollThumbGeometry(100, 200, 200, 120, 2).offset).toBe(0)
    expect(scrollThumbGeometry(-100, 200, 200, 120, 2).offset).toBe(60)
  })

  test('never shrinks below the minimum thumb or leaves the track', () => {
    // 2.5% visible share would give a 1 pt thumb on a 40 pt track.
    const { offset, size } = scrollThumbGeometry(0, 1000, 100, 40, 4)
    expect(size).toBe(SCROLLBAR_MIN_THUMB)
    expect(offset).toBeGreaterThanOrEqual(0)
    expect(offset + size).toBeLessThanOrEqual(40)
  })
})

describe('panForThumbDrag', () => {
  test('moves the view in the opposite direction and clamps', () => {
    expect(panForThumbDrag(0, 30, 200, 200, 120, 2)).toBe(-100)
    expect(panForThumbDrag(0, -30, 200, 200, 120, 2)).toBe(100)
  })

  test('mirrors the full content range over the thumb travel', () => {
    // 4× content 200 over a 400 screen: range 400, thumb 60 of a 120 track.
    expect(panForThumbDrag(0, 30, 200, 400, 120, 4)).toBe(-200)
    expect(panForThumbDrag(0, -15, 200, 400, 120, 4)).toBe(100)
  })

  test('ignores drags when scrolling is impossible', () => {
    expect(panForThumbDrag(0, 20, 200, 200, 120, 1)).toBe(0)
    expect(panForThumbDrag(0, 20, 200, 200, 0, 2)).toBe(0)
    expect(panForThumbDrag(0, 20, 40, 800, 120, 4)).toBe(0)
  })
})

describe('scrollbarTrackRect', () => {
  const islandRect = { height: 56, left: 224, top: 16, width: 160 }
  const zoomRect = { height: 56, left: 120, top: 728, width: 160 }
  const place = (axis: 'horizontal' | 'vertical', viewportHeight = 800) =>
    scrollbarTrackRect({
      axis,
      islandRect,
      viewportWidth: 400,
      zoomIslandRect: viewportHeight === 800 ? zoomRect : { ...zoomRect, top: viewportHeight - 72 },
    })

  test('spans the full screen width a hair above the zoom island', () => {
    expect(place('horizontal')).toEqual({ height: 12, left: 0, top: 712, width: 400 })
  })

  test('fills the band between the two islands at the right edge', () => {
    expect(place('vertical')).toEqual({ height: 636, left: 384, top: 76, width: 12 })
  })

  test('stays inside the screen and clear of both islands', () => {
    for (const axis of ['horizontal', 'vertical'] as const) {
      const track = place(axis)
      expect(track.left).toBeGreaterThanOrEqual(0)
      expect(track.top).toBeGreaterThanOrEqual(0)
      expect(track.left + track.width).toBeLessThanOrEqual(400)
      expect(track.top + track.height).toBeLessThanOrEqual(800)
    }

    const vertical = place('vertical')
    const horizontal = place('horizontal')
    expect(vertical.top).toBeGreaterThanOrEqual(islandRect.top + islandRect.height)
    expect(horizontal.top + horizontal.height).toBeLessThanOrEqual(zoomRect.top)
    expect(vertical.top + vertical.height).toBeLessThanOrEqual(horizontal.top)
  })

  test('clamps the band to nothing on a screen too short for both islands', () => {
    expect(place('vertical', 160).height).toBe(0)
  })

  test('pins the bar thickness and inset inside the screen', () => {
    expect(SCROLLBAR_SCREEN_INSET + SCROLLBAR_THICKNESS).toBeLessThanOrEqual(16)
    expect(SCROLLBAR_ISLAND_GAP).toBeGreaterThan(0)
  })
})

describe('previewScrollbarTrackRect', () => {
  const place = (axis: 'horizontal' | 'vertical') =>
    previewScrollbarTrackRect({
      axis,
      bottomInset: 24,
      topInset: 40,
      viewportHeight: 800,
      viewportWidth: 400,
    })

  test('spans the width just above the bottom nav inset', () => {
    expect(place('horizontal')).toEqual({ height: 12, left: 0, top: 760, width: 400 })
  })

  test('fills the available height inside the right edge', () => {
    expect(place('vertical')).toEqual({ height: 716, left: 384, top: 44, width: 12 })
  })

  test('keeps both bars inside the safe area and above the horizontal bar', () => {
    const vertical = place('vertical')
    const horizontal = place('horizontal')

    expect(vertical.top).toBeGreaterThanOrEqual(40)
    expect(vertical.left + vertical.width).toBeLessThanOrEqual(400)
    expect(vertical.top + vertical.height).toBeLessThanOrEqual(horizontal.top)
    expect(horizontal.top + horizontal.height).toBeLessThanOrEqual(800 - 24)
  })
})

describe('scrollbar containment at every zoom step', () => {
  const islandRect = { height: 56, left: 224, top: 16, width: 160 }
  const zoomRect = { height: 56, left: 120, top: 728, width: 160 }
  const trackFor = (axis: 'horizontal' | 'vertical') =>
    scrollbarTrackRect({
      axis,
      islandRect,
      viewportWidth: 400,
      zoomIslandRect: zoomRect,
    })

  test.each(ZOOM_STEPS)('keeps both thumbs inside their tracks at %sx', scale => {
    for (const [axis, contentLength, viewportLength] of [
      ['vertical', 400, 800],
      ['horizontal', 400, 400],
    ] as const) {
      const track = trackFor(axis)
      const trackLength = axis === 'vertical' ? track.height : track.width
      const limit = maxPanFor(contentLength, viewportLength, scale)

      for (const pan of [-limit, 0, limit]) {
        const { offset, size } = scrollThumbGeometry(
          pan,
          contentLength,
          viewportLength,
          trackLength,
          scale,
        )
        expect(size).toBeGreaterThan(0)
        expect(size).toBeLessThanOrEqual(trackLength)
        expect(offset).toBeGreaterThanOrEqual(0)
        expect(offset + size).toBeLessThanOrEqual(trackLength)
      }
    }
  })
})

describe('zoomIslandLeft', () => {
  test('centres the capsule and never goes negative', () => {
    expect(zoomIslandLeft(400)).toBe((400 - ZOOM_ISLAND_WIDTH) / 2)
    expect(zoomIslandLeft(80)).toBe(0)
  })
})
