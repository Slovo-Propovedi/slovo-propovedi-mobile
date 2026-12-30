// Wide fullscreen player (tablet/desktop) geometry: the queue slides in as a
// right-hand panel inside a centered player composition while the main content
// shifts left by half the panel. Narrow layouts never call these helpers.
import { PLAYER_LATERAL_GUTTER } from '../ui/FullscreenContent/playerLateralGutter'

/** Largest tablet long side (iPad Pro 12.9"): the composition never grows wider. */
export const WIDE_PLAYER_MAX_WIDTH = 1366 as const
/** Minimum width of the wide queue panel, in dp. */
export const WIDE_QUEUE_PANEL_MIN_WIDTH = 320 as const
/** Wide fullscreen controls column maximum cap, in dp. */
export const WIDE_FULLSCREEN_COLUMN_WIDTH = 600 as const
/** Floor of the dynamic wide column, in dp. */
const WIDE_FULLSCREEN_COLUMN_MIN_WIDTH = 320 as const
// Both lateral gutters the wide controls column sits in.
const WIDE_FULLSCREEN_COLUMN_GUTTERS = PLAYER_LATERAL_GUTTER * 2
// Left region reserve (column floor + both gutters) the panel never eats into.
const WIDE_QUEUE_PANEL_LEFT_RESERVE =
  WIDE_FULLSCREEN_COLUMN_MIN_WIDTH + WIDE_FULLSCREEN_COLUMN_GUTTERS
/** Wide fullscreen artwork cap, in dp. */
export const WIDE_FULLSCREEN_ARTWORK_MAX = 420 as const
// Share of the composition width the panel takes before clamping (Apple Music reference).
const WIDE_QUEUE_PANEL_WIDTH_RATIO = 0.53

/**
 * Centered composition of a wide window, capped at the largest tablet long side. Worklet-safe.
 * @param windowWidth - Live window width, in dp.
 */
export const getWidePlayerComposition = (
  windowWidth: number,
): { offsetX: number; width: number } => {
  'worklet'
  const width = Math.min(windowWidth, WIDE_PLAYER_MAX_WIDTH)

  return { offsetX: (windowWidth - width) / 2, width }
}

/**
 * Queue panel width: 53% of the composition, clamped to min and left reserve. Worklet-safe.
 * @param windowWidth - Live window width, in dp.
 */
export const getWideQueuePanelWidth = (windowWidth: number): number => {
  'worklet'
  const { width: compositionWidth } = getWidePlayerComposition(windowWidth)
  const scaled = Math.round(compositionWidth * WIDE_QUEUE_PANEL_WIDTH_RATIO)
  const max = Math.max(WIDE_QUEUE_PANEL_MIN_WIDTH, compositionWidth - WIDE_QUEUE_PANEL_LEFT_RESERVE)

  return Math.min(Math.max(scaled, WIDE_QUEUE_PANEL_MIN_WIDTH), max)
}

/**
 * Queue panel slide translate: off the right edge at 0, flush at 1. Worklet-safe.
 * @param slideProgress - Queue slide progress (0 = closed, 1 = open).
 * @param panelWidth - Width of the queue panel, in dp.
 */
export const getWideQueuePanelTranslateX = (slideProgress: number, panelWidth: number): number => {
  'worklet'

  return panelWidth * (1 - slideProgress)
}

/**
 * Queue panel window X: composition right edge plus the live slide translate. Worklet-safe.
 * @param windowWidth - Live window width, in dp.
 * @param slideProgress - Queue slide progress (0 = closed, 1 = open).
 */
export const getWideQueuePanelWindowX = (windowWidth: number, slideProgress: number): number => {
  'worklet'
  const composition = getWidePlayerComposition(windowWidth)
  const panelWidth = getWideQueuePanelWidth(windowWidth)

  return (
    composition.offsetX +
    composition.width -
    panelWidth +
    getWideQueuePanelTranslateX(slideProgress, panelWidth)
  )
}

/**
 * Column width: 600 cap, narrowed to fit the left region, floored at 320. Worklet-safe.
 * @param windowWidth - Live window width, in dp.
 */
export const getWideFullscreenColumnWidth = (windowWidth: number): number => {
  'worklet'
  const compositionWidth = getWidePlayerComposition(windowWidth).width
  const leftRegion = compositionWidth - getWideQueuePanelWidth(windowWidth)

  return Math.min(
    Math.max(leftRegion - WIDE_FULLSCREEN_COLUMN_GUTTERS, WIDE_FULLSCREEN_COLUMN_MIN_WIDTH),
    WIDE_FULLSCREEN_COLUMN_WIDTH,
  )
}

/**
 * Artwork cap: 420, narrowed to fit the left region beside the open panel. Worklet-safe.
 * @param windowWidth - Live window width, in dp.
 */
export const getWideArtworkFitCap = (windowWidth: number): number => {
  'worklet'
  const compositionWidth = getWidePlayerComposition(windowWidth).width
  const leftRegion = compositionWidth - getWideQueuePanelWidth(windowWidth)

  return Math.min(
    WIDE_FULLSCREEN_ARTWORK_MAX,
    Math.max(0, leftRegion - WIDE_FULLSCREEN_COLUMN_GUTTERS),
  )
}

/**
 * Main content shift: half the panel left at full open, zero at rest. Worklet-safe.
 * @param slideProgress - Queue slide progress (0 = closed, 1 = open).
 * @param panelWidth - Width of the queue panel, in dp.
 */
export const getWideQueueContentShiftX = (slideProgress: number, panelWidth: number): number => {
  'worklet'

  return -(panelWidth / 2) * slideProgress
}

// Persistent layer shift: the content shift on wide, zero on the narrow layout. Worklet-safe.
export const getWideQueueLayerShiftX = (
  slideProgress: number,
  panelWidth: number,
  wide: boolean,
): number => {
  'worklet'
  if (!wide) return 0

  return getWideQueueContentShiftX(slideProgress, panelWidth)
}
