import {
  getWideArtworkFitCap,
  getWideFullscreenColumnWidth,
  getWidePlayerComposition,
  getWideQueueContentShiftX,
  getWideQueueLayerShiftX,
  getWideQueuePanelOpacity,
  getWideQueuePanelWidth,
  getWideQueuePanelWindowX,
  WIDE_FULLSCREEN_ARTWORK_MAX,
  WIDE_FULLSCREEN_COLUMN_WIDTH,
  WIDE_PLAYER_MAX_WIDTH,
  WIDE_QUEUE_PANEL_MIN_WIDTH,
} from './wideFullscreenPlayerLayout'

const PANEL_WIDTH = 400
const LAYOUT_WIDTHS = [768, 1024, 1440, 2560]

describe('getWidePlayerComposition', () => {
  test('keeps the composition at the window width below the cap', () => {
    expect(getWidePlayerComposition(768)).toEqual({ offsetX: 0, width: 768 })
    expect(getWidePlayerComposition(1024)).toEqual({ offsetX: 0, width: 1024 })
  })

  test('caps the composition at the largest tablet long side and centers it', () => {
    expect(WIDE_PLAYER_MAX_WIDTH).toBe(1366)
    expect(getWidePlayerComposition(1440)).toEqual({ offsetX: 37, width: 1366 })
    expect(getWidePlayerComposition(2560)).toEqual({ offsetX: 597, width: 1366 })
  })

  test.each(LAYOUT_WIDTHS)('%i: keeps the composition centered symmetrically', windowWidth => {
    const composition = getWidePlayerComposition(windowWidth)

    expect(composition.offsetX * 2 + composition.width).toBe(windowWidth)
  })
})

describe('getWideQueuePanelWidth', () => {
  test('takes 53% of the composition width clamped by the min and the left reserve', () => {
    expect(getWideQueuePanelWidth(768)).toBe(384)
    expect(getWideQueuePanelWidth(1024)).toBe(543)
    expect(getWideQueuePanelWidth(1440)).toBe(724)
    expect(getWideQueuePanelWidth(2560)).toBe(724)
  })

  test('clamps to the minimum for narrow windows', () => {
    expect(getWideQueuePanelWidth(300)).toBe(WIDE_QUEUE_PANEL_MIN_WIDTH)
    expect(getWideQueuePanelWidth(0)).toBe(WIDE_QUEUE_PANEL_MIN_WIDTH)
  })

  test.each(LAYOUT_WIDTHS)(
    '%i: leaves the left region at least column min + gutters',
    windowWidth => {
      const compositionWidth = getWidePlayerComposition(windowWidth).width

      expect(getWideQueuePanelWidth(windowWidth)).toBeLessThanOrEqual(compositionWidth - 384)
    },
  )
})

describe('getWideQueuePanelWindowX', () => {
  test.each([
    [768, 384],
    [1024, 481],
    [1440, 679],
    [2560, 1239],
  ])('%i: anchors the panel to the right edge of the composition', (windowWidth, expected) => {
    expect(getWideQueuePanelWindowX(windowWidth)).toBe(expected)
  })

  test('stays at the composition right edge on windows wider than the cap', () => {
    const windowWidth = 1920
    const composition = getWidePlayerComposition(windowWidth)

    expect(getWideQueuePanelWindowX(windowWidth)).toBe(
      composition.offsetX + composition.width - getWideQueuePanelWidth(windowWidth),
    )
  })
})

describe('getWideQueueContentShiftX', () => {
  test('shifts the main content left by half the panel as the panel slides in', () => {
    expect(getWideQueueContentShiftX(0, PANEL_WIDTH)).toBeCloseTo(0, 10)
    expect(getWideQueueContentShiftX(0.5, PANEL_WIDTH)).toBe(-100)
    expect(getWideQueueContentShiftX(1, PANEL_WIDTH)).toBe(-200)
  })
})

describe('getWideQueuePanelOpacity', () => {
  test('stays invisible until the content shift reaches 75%', () => {
    expect(getWideQueuePanelOpacity(0)).toBe(0)
    expect(getWideQueuePanelOpacity(0.5)).toBe(0)
    expect(getWideQueuePanelOpacity(0.74)).toBe(0)
    expect(getWideQueuePanelOpacity(0.75)).toBe(0)
  })

  test('ramps linearly across the tail of the shift', () => {
    expect(getWideQueuePanelOpacity(0.83)).toBeCloseTo(0.32, 10)
    expect(getWideQueuePanelOpacity(0.92)).toBeCloseTo(0.68, 10)
    expect(getWideQueuePanelOpacity(1)).toBe(1)
  })

  test('is symmetric on the way down through the same ramp', () => {
    const descending = [1, 0.92, 0.83, 0.75, 0.5, 0]

    expect(descending.map(getWideQueuePanelOpacity)).toEqual([
      1,
      expect.closeTo(0.68, 10),
      expect.closeTo(0.32, 10),
      0,
      0,
      0,
    ])
  })
})

describe('getWideQueueLayerShiftX', () => {
  test('shifts wide layers by the same amount as the content surfaces', () => {
    for (const slide of [0, 0.25, 0.5, 1])
      expect(getWideQueueLayerShiftX(slide, PANEL_WIDTH, true)).toBe(
        getWideQueueContentShiftX(slide, PANEL_WIDTH),
      )
  })

  test('leaves narrow layers unshifted at any slide progress', () => {
    for (const slide of [0, 0.5, 1])
      expect(getWideQueueLayerShiftX(slide, PANEL_WIDTH, false)).toBe(0)
  })
})

describe('WIDE_FULLSCREEN_COLUMN_WIDTH', () => {
  test('caps the wide fullscreen controls column at 600dp', () => {
    expect(WIDE_FULLSCREEN_COLUMN_WIDTH).toBe(600)
  })
})

describe('getWideFullscreenColumnWidth', () => {
  const GUTTERS = 2 * 32

  test.each([
    [768, 320],
    [960, 387],
    [1024, 417],
    [1440, 578],
    [2560, 578],
  ])('%i: fits the column beside the panel inside the composition', (windowWidth, expected) => {
    expect(getWideFullscreenColumnWidth(windowWidth)).toBe(expected)
  })

  test.each(LAYOUT_WIDTHS)(
    '%i: derives the column from the composition left region',
    windowWidth => {
      const composition = getWidePlayerComposition(windowWidth)
      const leftRegion = composition.width - getWideQueuePanelWidth(windowWidth)

      expect(getWideFullscreenColumnWidth(windowWidth)).toBe(
        Math.min(Math.max(leftRegion - GUTTERS, 320), WIDE_FULLSCREEN_COLUMN_WIDTH),
      )
    },
  )

  test('floors the column at 320dp on tiny windows', () => {
    expect(getWideFullscreenColumnWidth(600)).toBe(320)
    expect(getWideFullscreenColumnWidth(300)).toBe(320)
    expect(getWideFullscreenColumnWidth(0)).toBe(320)
  })
})

describe('getWideArtworkFitCap', () => {
  test.each([
    [768, 320],
    [1024, 417],
    [1440, WIDE_FULLSCREEN_ARTWORK_MAX],
    [2560, WIDE_FULLSCREEN_ARTWORK_MAX],
  ])('%i: caps the artwork beside the open panel', (windowWidth, expected) => {
    expect(getWideArtworkFitCap(windowWidth)).toBe(expected)
  })

  test('never exceeds the wide artwork maximum', () => {
    for (const windowWidth of LAYOUT_WIDTHS)
      expect(getWideArtworkFitCap(windowWidth)).toBeLessThanOrEqual(WIDE_FULLSCREEN_ARTWORK_MAX)
  })
})
