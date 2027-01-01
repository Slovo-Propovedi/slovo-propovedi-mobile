import { type AnchorRect } from './anchorRect'

/**
 * Button-state circle diameter: the circle fitted into the measured trigger
 * box (its shorter side). Zero when the anchor is unknown, which switches the
 * entrance to the uniform scale fallback.
 * @param anchorRect - Trigger anchor rect in window coordinates, or null.
 * @returns Diameter in px, or 0 when unknown.
 */
export const computeMenuStartDiameter = (anchorRect: AnchorRect | null): number => {
  if (!anchorRect || anchorRect.width <= 0 || anchorRect.height <= 0) return 0

  return Math.min(anchorRect.width, anchorRect.height)
}

/**
 * Size-driven shape morph of the menu surface: at progress 0 the surface is a
 * perfect circle with the button diameter, at progress 1 it is the measured
 * menu box (both axes interpolate independently, so aspect never distorts the
 * circle start).
 * @param params - Diameter, measured menu box and morph progress.
 * @param params.diameter - Button-state circle diameter in px.
 * @param params.menuHeight - Measured menu height in px.
 * @param params.menuWidth - Measured menu width in px.
 * @param params.progress - Morph progress in [0, 1] (0 = button, 1 = menu).
 * @returns Interpolated surface width and height in px.
 */
export const computeMenuShapeSize = ({
  diameter,
  menuHeight,
  menuWidth,
  progress,
}: {
  diameter: number
  menuHeight: number
  menuWidth: number
  progress: number
}): { height: number; width: number } => {
  'worklet'
  return {
    height: diameter + (menuHeight - diameter) * progress,
    width: diameter + (menuWidth - diameter) * progress,
  }
}

/**
 * Translate that keeps the shrinking/growing circle centred on the trigger
 * while the surface's own width/height morphs toward the measured menu box.
 * The box keeps its right edge fixed; vertically it is pinned by its top
 * (`pin: 'top'`, anchored dropdowns) or its bottom (`pin: 'bottom'`, the
 * fullscreen player sheet). At progress 0 the circle center lands exactly on
 * the anchor center; at progress 1 the translate is zero (resting placement).
 * @param params - Button rect, menu box, pin side, pivot delta and progress.
 * @param params.diameter - Button-state circle diameter in px.
 * @param params.menuHeight - Measured menu height in px.
 * @param params.menuWidth - Measured menu width in px.
 * @param params.pin - Vertically pinned box edge (`top` or `bottom`).
 * @param params.pivotX - Anchor center X minus resting menu center X.
 * @param params.pivotY - Anchor center Y minus resting menu center Y.
 * @param params.progress - Morph progress in [0, 1] (0 = button, 1 = menu).
 * @returns Translate values for the entrance transform.
 */
export const computeEntranceTransform = ({
  diameter,
  menuHeight,
  menuWidth,
  pin = 'top',
  pivotX,
  pivotY,
  progress,
}: {
  diameter: number
  menuHeight: number
  menuWidth: number
  pin?: 'bottom' | 'top'
  pivotX: number
  pivotY: number
  progress: number
}): { translateX: number; translateY: number } => {
  'worklet'
  const remaining = 1 - progress
  const verticalSign = pin === 'top' ? 1 : -1
  // `|| 0` normalizes -0 (produced at progress 1 against a negative delta).
  return {
    translateX: remaining * (pivotX - (menuWidth - diameter) / 2) || 0,
    translateY: remaining * (pivotY + (verticalSign * (menuHeight - diameter)) / 2) || 0,
  }
}

/**
 * Anchor-to-menu-center delta in window coordinates. The menu is placed by its
 * `right`/`top`; its left edge is `viewportWidth - right - menuWidth`.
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
  return {
    translateX:
      anchorRect.x + anchorRect.width / 2 - (viewportWidth - position.right - menuWidth / 2),
    translateY: anchorRect.y + anchorRect.height / 2 - (position.top + menuHeight / 2),
  }
}
