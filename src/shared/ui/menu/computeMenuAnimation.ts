import { MENU_RUBBER_BAND_CONTAINER_PX, MENU_RUBBER_BAND_CONTENT_PX } from './menuConstants'

const JELLY_RAMP_PX = 60
const JELLY_MAX_SCALE_DELTA = 0.08
const JELLY_MAX_RADIUS_GROWTH = 0.5
const RUBBER_BAND_DAMPING = 0.3

/**
 * Rubber-band deformation while the menu is dragged past its free space.
 * Progress is `clamp(overDrag / 60, 0, 1)`; height and corner radius always
 * grow (`scaleY = 1 + 0.08p`, `borderRadius = baseRadius * (1 + 0.5p)`), while
 * the width follows the edge being over-dragged: at the top edge the container
 * narrows (`scaleX = 1 - 0.08p`), at the bottom edge it widens
 * (`scaleX = 1 + 0.08p`).
 * @param params - Over-drag distance, resting corner radius and the edge.
 * @param params.baseRadius - Resting corner radius of the menu.
 * @param params.edge - Boundary being over-dragged: `top` or `bottom`.
 * @param params.overDrag - Distance dragged past the free-space limit in px.
 * @returns Squash/stretch scale factors and the grown corner radius.
 */
export const computeJelly = ({
  baseRadius,
  edge,
  overDrag,
}: {
  baseRadius: number
  edge: 'bottom' | 'top'
  overDrag: number
}): { borderRadius: number; scaleX: number; scaleY: number } => {
  'worklet'
  const progress = Math.min(Math.max(overDrag, 0), JELLY_RAMP_PX) / JELLY_RAMP_PX
  const grow = JELLY_MAX_SCALE_DELTA * progress

  return {
    borderRadius: baseRadius * (1 + JELLY_MAX_RADIUS_GROWTH * progress),
    scaleX: edge === 'top' ? 1 - grow : 1 + grow,
    scaleY: 1 + grow,
  }
}

/**
 * Free-drag travel before rubber-banding, identical in shape for both
 * directions: the menu translates 1:1 until its edge reaches the viewport edge
 * gap, so `upLimit = top - gap` and `downLimit = viewportHeight - top -
 * menuHeight - gap`, each clamped to 0. Equal gaps up and down yield equal
 * limits.
 * @param params - Menu placement and viewport geometry.
 * @param params.gap - Margin kept from the window edges.
 * @param params.menuHeight - Measured menu height in px.
 * @param params.top - Computed menu top position in px.
 * @param params.viewportHeight - Layout viewport height in px.
 * @returns Free travel toward the top and bottom edges in px.
 */
export const computeMenuDragLimits = ({
  gap,
  menuHeight,
  top,
  viewportHeight,
}: {
  gap: number
  menuHeight: number
  top: number
  viewportHeight: number
}): { downLimit: number; upLimit: number } => {
  'worklet'
  return {
    downLimit: Math.max(0, viewportHeight - top - menuHeight - gap),
    upLimit: Math.max(0, top - gap),
  }
}

/**
 * Container drag with rubber-band damping: 1:1 within `±limitPx`, beyond it
 * the offset grows by 30% of the overshoot, capped at 10px of extra travel so
 * the menu barely moves past the edge.
 * @param dragPx - Raw drag translation in px.
 * @param limitPx - Free space toward that edge (negative values clamp to 0).
 * @returns Damped container offset with the same sign as the drag.
 */
export const rubberBandOffset = (dragPx: number, limitPx: number): number => {
  'worklet'
  const limit = Math.max(0, limitPx)
  const overshoot = Math.abs(dragPx) - limit

  if (overshoot <= 0) return dragPx

  const damped = Math.min(overshoot * RUBBER_BAND_DAMPING, MENU_RUBBER_BAND_CONTAINER_PX)

  return Math.sign(dragPx) * (limit + damped)
}

/**
 * Content slide inside the menu during an over-drag: 0 within the free space,
 * then 30% of the overshoot in the pull direction, capped at 30px. With the
 * smaller container cap this makes the content lead the finger past the edge
 * (two-layer rubber-band).
 * @param dragPx - Raw drag translation in px.
 * @param limitPx - Free space toward that edge (negative values clamp to 0).
 * @returns Extra content offset with the same sign as the drag.
 */
export const contentRubberBandOffset = (dragPx: number, limitPx: number): number => {
  'worklet'
  const limit = Math.max(0, limitPx)
  const overshoot = Math.abs(dragPx) - limit

  if (overshoot <= 0) return 0

  const damped = Math.min(overshoot * RUBBER_BAND_DAMPING, MENU_RUBBER_BAND_CONTENT_PX)

  return Math.sign(dragPx) * damped
}
