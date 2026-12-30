import {
  getWideQueueContentShiftX,
  getWideQueuePanelTranslateX,
  getWideQueuePanelWidth,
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

describe('getWideQueuePanelTranslateX', () => {
  test('slides the panel in from the right edge', () => {
    expect(getWideQueuePanelTranslateX(0, PANEL_WIDTH)).toBe(PANEL_WIDTH)
    expect(getWideQueuePanelTranslateX(0.5, PANEL_WIDTH)).toBe(200)
    expect(getWideQueuePanelTranslateX(1, PANEL_WIDTH)).toBe(0)
  })
})
