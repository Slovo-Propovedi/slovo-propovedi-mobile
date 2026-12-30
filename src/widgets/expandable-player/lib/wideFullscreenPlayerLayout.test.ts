import {
  getWideFullscreenColumnWidth,
  getWideQueueContentShiftX,
  getWideQueueLayerShiftX,
  getWideQueuePanelTranslateX,
  getWideQueuePanelWidth,
  WIDE_FULLSCREEN_COLUMN_WIDTH,
  WIDE_QUEUE_PANEL_MAX_WIDTH,
  WIDE_QUEUE_PANEL_MIN_WIDTH,
} from './wideFullscreenPlayerLayout'

const PANEL_WIDTH = 400

describe('getWideQueuePanelWidth', () => {
  test('scales with the window width between the min and max caps', () => {
    expect(getWideQueuePanelWidth(1024)).toBe(430)
    expect(getWideQueuePanelWidth(768)).toBe(323)
  })

  test('clamps to the minimum for narrow windows', () => {
    expect(getWideQueuePanelWidth(300)).toBe(WIDE_QUEUE_PANEL_MIN_WIDTH)
    expect(getWideQueuePanelWidth(0)).toBe(WIDE_QUEUE_PANEL_MIN_WIDTH)
  })

  test('clamps to the maximum on large windows', () => {
    expect(getWideQueuePanelWidth(1440)).toBe(WIDE_QUEUE_PANEL_MAX_WIDTH)
    expect(getWideQueuePanelWidth(2000)).toBe(WIDE_QUEUE_PANEL_MAX_WIDTH)
  })
})

describe('getWideQueueContentShiftX', () => {
  test('shifts the main content left by half the panel as the panel slides in', () => {
    expect(getWideQueueContentShiftX(0, PANEL_WIDTH)).toBeCloseTo(0, 10)
    expect(getWideQueueContentShiftX(0.5, PANEL_WIDTH)).toBe(-100)
    expect(getWideQueueContentShiftX(1, PANEL_WIDTH)).toBe(-200)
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

  test('fits the column beside the panel on medium windows', () => {
    for (const windowWidth of [768, 960, 1024])
      expect(getWideFullscreenColumnWidth(windowWidth)).toBe(
        windowWidth - getWideQueuePanelWidth(windowWidth) - GUTTERS,
      )
  })

  test('caps the column at 600dp on large windows', () => {
    expect(getWideFullscreenColumnWidth(1440)).toBe(WIDE_FULLSCREEN_COLUMN_WIDTH)
    expect(getWideFullscreenColumnWidth(2000)).toBe(WIDE_FULLSCREEN_COLUMN_WIDTH)
  })

  test('floors the column at 320dp on tiny windows', () => {
    expect(getWideFullscreenColumnWidth(600)).toBe(320)
    expect(getWideFullscreenColumnWidth(300)).toBe(320)
    expect(getWideFullscreenColumnWidth(0)).toBe(320)
  })
})

describe('getWideQueuePanelTranslateX', () => {
  test('slides the panel in from the right edge', () => {
    expect(getWideQueuePanelTranslateX(0, PANEL_WIDTH)).toBe(PANEL_WIDTH)
    expect(getWideQueuePanelTranslateX(0.5, PANEL_WIDTH)).toBe(200)
    expect(getWideQueuePanelTranslateX(1, PANEL_WIDTH)).toBe(0)
  })
})
