// Wide fullscreen player (tablet/desktop) geometry: the queue slides in as a
// right-hand panel while the main content shifts left by half the panel.
import { PLAYER_LATERAL_GUTTER } from '../ui/FullscreenContent/playerLateralGutter'

/** Minimum width of the wide queue panel, in dp. */
export const WIDE_QUEUE_PANEL_MIN_WIDTH = 320 as const
/** Maximum width of the wide queue panel, in dp. */
export const WIDE_QUEUE_PANEL_MAX_WIDTH = 440 as const
// Wide fullscreen controls column maximum cap: progress, time labels, transport
// and actions form one centered column of this width on tablet/desktop windows.
export const WIDE_FULLSCREEN_COLUMN_WIDTH = 600 as const
// Floor of the dynamic wide column: even beside the queue panel on a small
// window the column never collapses below this usable width.
const WIDE_FULLSCREEN_COLUMN_MIN_WIDTH = 320 as const
// Both lateral gutters the wide controls column sits in.
const WIDE_FULLSCREEN_COLUMN_GUTTERS = PLAYER_LATERAL_GUTTER * 2
// Wide fullscreen artwork cap: the big cover shrinks below the desktop maximum
// so the wide layout reads more compact beside the queue panel.
export const WIDE_FULLSCREEN_ARTWORK_MAX = 420 as const
// Share of the window width the panel takes before clamping.
const WIDE_QUEUE_PANEL_WIDTH_RATIO = 0.42

/**
 * Width of the wide queue panel for a window width: a ratio of the window
 * clamped between the min and max caps. Worklet-safe.
 * @param windowWidth - Live window width, in dp.
 */
export const getWideQueuePanelWidth = (windowWidth: number): number => {
  'worklet'
  const scaled = Math.round(windowWidth * WIDE_QUEUE_PANEL_WIDTH_RATIO)

  return Math.min(Math.max(scaled, WIDE_QUEUE_PANEL_MIN_WIDTH), WIDE_QUEUE_PANEL_MAX_WIDTH)
}

/**
 * Width of the wide fullscreen content column for a window width: the 600 cap,
 * narrowed so the centered column always fits the left region beside the open
 * queue panel within the shared lateral gutters, floored at 320. Worklet-safe.
 * @param windowWidth - Live window width, in dp.
 */
export const getWideFullscreenColumnWidth = (windowWidth: number): number => {
  'worklet'
  const besidePanel =
    windowWidth - getWideQueuePanelWidth(windowWidth) - WIDE_FULLSCREEN_COLUMN_GUTTERS

  return Math.min(
    Math.max(besidePanel, WIDE_FULLSCREEN_COLUMN_MIN_WIDTH),
    WIDE_FULLSCREEN_COLUMN_WIDTH,
  )
}

/**
 * Horizontal shift of the main content while the queue panel slides in: half
 * the panel width to the left at full open, zero at rest. Worklet-safe.
 * @param slideProgress - Queue slide progress (0 = closed, 1 = open).
 * @param panelWidth - Width of the queue panel, in dp.
 */
export const getWideQueueContentShiftX = (slideProgress: number, panelWidth: number): number => {
  'worklet'

  return -(panelWidth / 2) * slideProgress
}

/**
 * Horizontal translation of the queue panel: parked off the right edge when
 * closed, flush with the right edge when open. Worklet-safe.
 * @param slideProgress - Queue slide progress (0 = closed, 1 = open).
 * @param panelWidth - Width of the queue panel, in dp.
 */
export const getWideQueuePanelTranslateX = (slideProgress: number, panelWidth: number): number => {
  'worklet'

  return panelWidth * (1 - slideProgress)
}

/**
 * Horizontal shift of the persistent fullscreen layers: the same content shift
 * the surface wrappers get while the queue panel slides in, zero on the narrow
 * layout where the layers fly to the compact queue row instead. Worklet-safe.
 * @param slideProgress - Queue slide progress (0 = closed, 1 = open).
 * @param panelWidth - Width of the queue panel, in dp.
 * @param wide - Whether the wide fullscreen layout applies.
 */
export const getWideQueueLayerShiftX = (
  slideProgress: number,
  panelWidth: number,
  wide: boolean,
): number => {
  'worklet'
  if (!wide) return 0

  return getWideQueueContentShiftX(slideProgress, panelWidth)
}
