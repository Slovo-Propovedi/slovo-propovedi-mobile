const JELLY_RAMP_PX = 60
const JELLY_MAX_SCALE_DELTA = 0.08
const JELLY_MAX_RADIUS_GROWTH = 0.5
const RUBBER_BAND_DAMPING = 0.3
const RUBBER_BAND_MAX_EXTRA_PX = 60

/**
 * Translation that keeps the anchor point visually fixed while the menu scales
 * around its own center: scaling away from the anchor costs
 * `(1 - scale) * (anchorCenter - menuCenter)`. Uses translate instead of
 * `transformOrigin` so native and web compose the same transform and the math
 * stays unit-testable.
 * @param params - Scale factor and window-space centers of anchor and menu.
 * @param params.anchorCenterX - Anchor center X in window coordinates.
 * @param params.anchorCenterY - Anchor center Y in window coordinates.
 * @param params.menuCenterX - Unscaled menu center X in window coordinates.
 * @param params.menuCenterY - Unscaled menu center Y in window coordinates.
 * @param params.scale - Current entrance scale in [0, 1].
 * @returns Translate values for the entrance transform.
 */
export const computeEntranceTransform = ({
  anchorCenterX,
  anchorCenterY,
  menuCenterX,
  menuCenterY,
  scale,
}: {
  anchorCenterX: number
  anchorCenterY: number
  menuCenterX: number
  menuCenterY: number
  scale: number
}): { translateX: number; translateY: number } => {
  'worklet'
  // `|| 0` normalizes -0 (produced at scale 1 against a negative delta).
  return {
    translateX: (1 - scale) * (anchorCenterX - menuCenterX) || 0,
    translateY: (1 - scale) * (anchorCenterY - menuCenterY) || 0,
  }
}

/**
 * Anchor-to-menu-center delta in window coordinates: the full pivot offset the
 * entrance translate is derived from (`translate = (1 - scale) * delta`).
 * The menu is placed by its `right`/`top`; its left edge is
 * `viewportWidth - right - menuWidth`.
 * @param params - Anchor rect, menu size/placement and window width.
 * @param params.anchorRect - Anchor rect in window coordinates.
 * @param params.anchorRect.height - Anchor height in px.
 * @param params.anchorRect.width - Anchor width in px.
 * @param params.anchorRect.x - Anchor left edge in window px.
 * @param params.anchorRect.y - Anchor top edge in window px.
 * @param params.menuHeight - Measured menu height in px.
 * @param params.menuWidth - Measured menu width in px.
 * @param params.position - Computed menu placement (right/top).
 * @param params.position.right - Menu distance from the window right edge.
 * @param params.position.top - Menu distance from the window top edge.
 * @param params.viewportWidth - Window width in px.
 * @returns Translate delta from the menu center to the anchor center.
 */
export const computeMenuPivot = ({
  anchorRect,
  menuHeight,
  menuWidth,
  position,
  viewportWidth,
}: {
  anchorRect: { height: number; width: number; x: number; y: number }
  menuHeight: number
  menuWidth: number
  position: { right: number; top: number }
  viewportWidth: number
}): { translateX: number; translateY: number } => {
  'worklet'
  return computeEntranceTransform({
    anchorCenterX: anchorRect.x + anchorRect.width / 2,
    anchorCenterY: anchorRect.y + anchorRect.height / 2,
    menuCenterX: viewportWidth - position.right - menuWidth / 2,
    menuCenterY: position.top + menuHeight / 2,
    scale: 0,
  })
}

/**
 * Rubber-band deformation while the menu is dragged past its free space.
 * Progress is `clamp(overDrag / 60, 0, 1)`, then `scaleX = 1 - 0.08 * progress`,
 * `scaleY = 1 + 0.08 * progress`, `borderRadius = baseRadius * (1 + 0.5 * progress)`.
 * Over-dragging past either edge gives the same overDrag magnitude, so both
 * directions squash the width and stretch the height.
 * @param params - Over-drag distance in px and the resting corner radius.
 * @param params.baseRadius - Resting corner radius of the menu.
 * @param params.overDrag - Distance dragged past the free-space limit in px.
 * @returns Squash/stretch scale factors and the grown corner radius.
 */
export const computeJelly = ({
  baseRadius,
  overDrag,
}: {
  baseRadius: number
  overDrag: number
}): { borderRadius: number; scaleX: number; scaleY: number } => {
  'worklet'
  const progress = Math.min(Math.max(overDrag, 0), JELLY_RAMP_PX) / JELLY_RAMP_PX
  return {
    borderRadius: baseRadius * (1 + JELLY_MAX_RADIUS_GROWTH * progress),
    scaleX: 1 - JELLY_MAX_SCALE_DELTA * progress,
    scaleY: 1 + JELLY_MAX_SCALE_DELTA * progress,
  }
}

/**
 * Finger-tracked drag with rubber-band damping: 1:1 within `±limitPx`, beyond
 * it the offset grows by 30% of the overshoot, capped at 60px of extra travel.
 * @param dragPx - Raw drag translation in px.
 * @param limitPx - Free space toward that edge (negative values clamp to 0).
 * @returns Damped offset with the same sign as the drag.
 */
export const rubberBandOffset = (dragPx: number, limitPx: number): number => {
  'worklet'
  const limit = Math.max(0, limitPx)
  const overshoot = Math.abs(dragPx) - limit

  if (overshoot <= 0) return dragPx

  const damped = Math.min(overshoot * RUBBER_BAND_DAMPING, RUBBER_BAND_MAX_EXTRA_PX)

  return Math.sign(dragPx) * (limit + damped)
}
