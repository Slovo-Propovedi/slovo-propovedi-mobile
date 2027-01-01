import { computeMenuShapeSize } from './computeMenuEntrance'
import {
  MENU_CORNER_RADIUS,
  MENU_ENTRANCE_CORNER_BIG_PX,
  MENU_ENTRANCE_CORNER_SMALL_PX,
} from './menuConstants'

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
 * @param params - Corner driver (1 = circle start, 0 = rest), jelly radius, circle radius.
 * @param params.corner - Corner driver in [0, 1] (1 = circle start, 0 = rest).
 * @param params.jellyRadius - Drag jelly radius delta base.
 * @param params.startRadius - Button-state circle radius in px.
 * @returns Long-form border radius values.
 */
export const computeMenuCornerRadii = ({
  corner,
  jellyRadius,
  startRadius,
}: {
  corner: number
  jellyRadius: number
  startRadius: number
}): {
  borderBottomLeftRadius: number
  borderBottomRightRadius: number
  borderTopLeftRadius: number
  borderTopRightRadius: number
} => {
  'worklet'
  const s = clampMenuProgress(corner)
  const jellyDelta = jellyRadius - MENU_CORNER_RADIUS
  const base = MENU_CORNER_RADIUS + (startRadius - MENU_CORNER_RADIUS) * s
  const bulge = Math.sin(s * Math.PI)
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
 * @param params - Morph state, measured sizes, circle diameter/radius and hasShape flag.
 * @param params.corner - Corner driver in [0, 1] (1 = circle start, 0 = rest).
 * @param params.diameter - Button-state circle diameter in px.
 * @param params.hasShape - True when a button rect and measured menu exist.
 * @param params.jellyRadius - Drag jelly radius.
 * @param params.menuHeight - Measured menu height in px.
 * @param params.menuWidth - Measured menu width in px.
 * @param params.progress - Shape morph progress in [0, 1].
 * @param params.startRadius - Button-state circle radius in px.
 * @returns Shape style (corners always, size keys only while morphing).
 */
export const computeMenuShapeStyle = ({
  corner,
  diameter,
  hasShape,
  jellyRadius,
  menuHeight,
  menuWidth,
  progress,
  startRadius,
}: {
  corner: number
  diameter: number
  hasShape: boolean
  jellyRadius: number
  menuHeight: number
  menuWidth: number
  progress: number
  startRadius: number
}) => {
  'worklet'
  const corners = computeMenuCornerRadii({ corner, jellyRadius, startRadius })
  const p = clampMenuProgress(progress)
  if (!hasShape || p >= 1) return corners
  const size = computeMenuShapeSize({ diameter, menuHeight, menuWidth, progress: p })
  return { ...corners, height: size.height, minWidth: size.width, width: size.width }
}
