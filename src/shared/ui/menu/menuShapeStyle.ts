import { computeMenuShapeSize } from './computeMenuEntrance'
import {
  MENU_CORNER_RADIUS,
  MENU_ENTRANCE_CIRCLE_CAP,
  MENU_ENTRANCE_CORNER_BIG_PX,
  MENU_ENTRANCE_CORNER_SMALL_PX,
} from './menuConstants'

// Shape morph is available only when the anchor diameter and the measured menu
// box are known; without them the entrance falls back to the uniform scale.
const hasMenuShape = ({ diameter, menuHeight, menuWidth }: MenuShapeInput): boolean => {
  'worklet'
  return diameter > 0 && menuWidth > 0 && menuHeight > 0
}

// Button-state circle radius: half the trigger diameter, or the fallback cap
// (tall menus stop at a rounded square) when the shape morph is unavailable.
const getStartRadius = ({ diameter, menuHeight }: MenuShapeInput): number => {
  'worklet'
  return diameter > 0 ? diameter / 2 : Math.min(menuHeight / 2, MENU_ENTRANCE_CIRCLE_CAP)
}

interface MenuShapeInput {
  diameter: number
  menuHeight: number
  menuWidth: number
}

/**
 * Clamps a morph driver (progress or corner-ness) into [0, 1].
 * @param value - Raw driver value.
 * @returns Clamped value in [0, 1].
 */
export const clampMenuProgress = (value: number): number => {
  'worklet'
  return Math.min(Math.max(value, 0), 1)
}

/**
 * Long-form corner radii of the menu shape: lerp from the button-circle radius
 * to the settled radius plus the gooey alternating bulge and the jelly delta.
 * The bulge is tied to the size morph progress (peaks mid-morph, zero when
 * the morph lands); the radius driver converges to 28 independently afterwards.
 * @param params - Radius driver, morph progress, jelly radius and shape inputs.
 * @param params.corner - Radius driver in [0, 1] (1 = circle start, 0 = rest).
 * @param params.diameter - Button-state circle diameter in px (0 = no anchor).
 * @param params.jellyRadius - Drag jelly radius delta base.
 * @param params.menuHeight - Measured menu height in px.
 * @param params.menuWidth - Measured menu width in px.
 * @param params.progress - Size morph progress in [0, 1] (drives the bulge).
 * @returns Long-form border radius values.
 */
export const computeMenuCornerRadii = ({
  corner,
  diameter,
  jellyRadius,
  menuHeight,
  menuWidth,
  progress,
}: {
  corner: number
  jellyRadius: number
  progress: number
} & MenuShapeInput): {
  borderBottomLeftRadius: number
  borderBottomRightRadius: number
  borderTopLeftRadius: number
  borderTopRightRadius: number
} => {
  'worklet'
  const s = clampMenuProgress(corner)
  const p = clampMenuProgress(progress)
  const jellyDelta = jellyRadius - MENU_CORNER_RADIUS
  const startRadius = getStartRadius({ diameter, menuHeight, menuWidth })
  const base = MENU_CORNER_RADIUS + (startRadius - MENU_CORNER_RADIUS) * s
  // Sin(π) is a float epsilon, not 0 — pin the landed/start edges exactly.
  const bulge = p === 0 || p === 1 ? 0 : Math.sin(p * Math.PI)
  return {
    borderBottomLeftRadius: base + MENU_ENTRANCE_CORNER_SMALL_PX * bulge + jellyDelta,
    borderBottomRightRadius: base + MENU_ENTRANCE_CORNER_BIG_PX * bulge + jellyDelta,
    borderTopLeftRadius: base + MENU_ENTRANCE_CORNER_BIG_PX * bulge + jellyDelta,
    borderTopRightRadius: base + MENU_ENTRANCE_CORNER_SMALL_PX * bulge + jellyDelta,
  }
}

/**
 * Shape of the node that paints the surface: size-driven morph (button circle
 * -> measured menu box) plus the corners. At rest the size keys drop out so
 * natural layout owns width/height again (no jump, content can resize).
 * @param params - Morph state, shape inputs and corner driver.
 * @param params.corner - Corner driver in [0, 1] (1 = circle start, 0 = rest).
 * @param params.diameter - Button-state circle diameter in px (0 = no anchor).
 * @param params.jellyRadius - Drag jelly radius.
 * @param params.menuHeight - Measured menu height in px.
 * @param params.menuWidth - Measured menu width in px.
 * @param params.progress - Shape morph progress in [0, 1].
 * @returns Shape style (corners always, size keys only while morphing).
 */
export const computeMenuShapeStyle = ({
  corner,
  diameter,
  jellyRadius,
  menuHeight,
  menuWidth,
  progress,
}: {
  corner: number
  jellyRadius: number
  progress: number
} & MenuShapeInput) => {
  'worklet'
  const corners = computeMenuCornerRadii({
    corner,
    diameter,
    jellyRadius,
    menuHeight,
    menuWidth,
    progress,
  })
  const p = clampMenuProgress(progress)
  if (!hasMenuShape({ diameter, menuHeight, menuWidth }) || p >= 1) return corners
  const size = computeMenuShapeSize({ diameter, menuHeight, menuWidth, progress: p })
  return { ...corners, height: size.height, minWidth: size.width, width: size.width }
}
