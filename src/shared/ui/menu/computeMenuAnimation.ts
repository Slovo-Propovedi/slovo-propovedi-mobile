import { MENU_RUBBER_BAND_CONTAINER_PX, MENU_RUBBER_BAND_CONTENT_PX } from './menuConstants'

export const JELLY_RAMP_PX = 60
const JELLY_MAX_SCALE_DELTA = 0.08
const JELLY_MAX_RADIUS_GROWTH = 0.5
const RUBBER_BAND_DAMPING = 0.3

/**
 * Rubber-band deformation while the menu is dragged.
 * Progress is `clamp(overDrag / 60, 0, 1)`; height and corner radius always
 * grow (`scaleY = 1 + 0.08p`, `borderRadius = baseRadius * (1 + 0.5p)`), while
 * the width follows the pull direction: pulling down narrows the container
 * (`scaleX = 1 - 0.08p`), pulling up widens it (`scaleX = 1 + 0.08p`).
 * @param params - Over-drag distance, resting corner radius and pull direction.
 * @param params.baseRadius - Resting corner radius of the menu.
 * @param params.overDrag - Distance dragged from rest in px.
 * @param params.pull - Finger pull direction: `down` or `up`.
 * @returns Squash/stretch scale factors and the grown corner radius.
 */
export const computeJelly = ({
  baseRadius,
  overDrag,
  pull,
}: {
  baseRadius: number
  overDrag: number
  pull: 'down' | 'up'
}): { borderRadius: number; scaleX: number; scaleY: number } => {
  'worklet'
  const progress = Math.min(Math.max(overDrag, 0), JELLY_RAMP_PX) / JELLY_RAMP_PX
  const grow = JELLY_MAX_SCALE_DELTA * progress

  return {
    borderRadius: baseRadius * (1 + JELLY_MAX_RADIUS_GROWTH * progress),
    scaleX: pull === 'down' ? 1 - grow : 1 + grow,
    scaleY: 1 + grow,
  }
}

/**
 * Pinned container drag: every movement is rubber-band from rest (no 1:1 free
 * travel). The offset grows by 30% of the raw drag distance and is capped at
 * 10px, so the menu stays visually pinned like an iOS sheet.
 * @param dragPx - Raw drag translation in px.
 * @returns Damped container offset with the same sign as the drag.
 */
export const rubberBandOffset = (dragPx: number): number => {
  'worklet'
  const distance = Math.abs(dragPx)

  if (distance <= 0) return 0

  const damped = Math.min(distance * RUBBER_BAND_DAMPING, MENU_RUBBER_BAND_CONTAINER_PX)

  return Math.sign(dragPx) * damped
}

/**
 * Content slide inside a pinned menu: 30% of the raw drag distance in the pull
 * direction, capped at 30px. Content leads the barely-moving container
 * (two-layer rubber-band) from the very first pixel of drag.
 * @param dragPx - Raw drag translation in px.
 * @returns Content offset with the same sign as the drag.
 */
export const contentRubberBandOffset = (dragPx: number): number => {
  'worklet'
  const distance = Math.abs(dragPx)

  if (distance <= 0) return 0

  const damped = Math.min(distance * RUBBER_BAND_DAMPING, MENU_RUBBER_BAND_CONTENT_PX)

  return Math.sign(dragPx) * damped
}
