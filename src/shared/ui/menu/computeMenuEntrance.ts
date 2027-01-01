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
 * Clamps the morph start scale from anchor/menu widths (button -> bubble origin).
 * @param anchorWidth - Measured trigger width in px.
 * @param menuWidth - Measured menu width in px.
 * @param fallback - Scale to use when sizes are unknown.
 * @param min - Lower clamp bound.
 * @param max - Upper clamp bound.
 * @returns Start scale for the entrance morph.
 */
export const clampMenuStartScale = (
  anchorWidth: number,
  menuWidth: number,
  fallback: number,
  min: number,
  max: number,
): number => {
  const ratio = anchorWidth > 0 && menuWidth > 0 ? anchorWidth / menuWidth : fallback
  return Math.min(max, Math.max(min, ratio))
}
