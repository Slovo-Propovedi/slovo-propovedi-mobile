import { computeEntranceTransform } from './computeMenuEntrance'
import { MENU_ENTRANCE_START_SCALE, MENU_ENTRANCE_WOBBLE_SCALE } from './menuConstants'
import { clampMenuProgress } from './menuShapeStyle'

/**
 * Container transform of the menu surface: the circle-centering translate
 * (generalized to the size morph; uniform scale fallback without a button
 * rect), the fallback scale and the wobble + jelly deform composed on top.
 * The entrance wobble follows the size morph progress (peaks mid-morph, zero
 * when it lands).
 * @param params - Morph, pivot, drag and entrance state.
 * @param params.diameter - Button-state circle diameter in px.
 * @param params.dragY - Vertical drag offset.
 * @param params.hasShape - True when a button rect and measured menu exist.
 * @param params.jellyScaleX - Drag jelly horizontal deform.
 * @param params.jellyScaleY - Drag jelly vertical deform.
 * @param params.menuHeight - Measured menu height in px.
 * @param params.menuWidth - Measured menu width in px.
 * @param params.pin - Vertically pinned box edge (`top` dropdowns, `bottom` sheet).
 * @param params.pivotX - Anchor-to-menu-center delta on X.
 * @param params.pivotY - Anchor-to-menu-center delta on Y.
 * @param params.progress - Shape morph progress in [0, 1].
 * @returns Transform entries for the surface.
 */
export const computeMenuSurfaceTransform = ({
  diameter,
  dragY,
  hasShape,
  jellyScaleX,
  jellyScaleY,
  menuHeight,
  menuWidth,
  pin,
  pivotX,
  pivotY,
  progress,
}: {
  diameter: number
  dragY: number
  hasShape: boolean
  jellyScaleX: number
  jellyScaleY: number
  menuHeight: number
  menuWidth: number
  pin: 'bottom' | 'top'
  pivotX: number
  pivotY: number
  progress: number
}): Array<Record<string, number>> => {
  'worklet'
  const p = clampMenuProgress(progress)
  // Sin(2π) is a float epsilon, not 0 — pin the landed/start edges exactly.
  const wobble = p === 0 || p === 1 ? 0 : Math.sin(p * Math.PI * 2)
  const scale = hasShape ? 1 : MENU_ENTRANCE_START_SCALE + (1 - MENU_ENTRANCE_START_SCALE) * p
  const translate = hasShape
    ? computeEntranceTransform({
        diameter,
        menuHeight,
        menuWidth,
        pin,
        pivotX,
        pivotY,
        progress: p,
      })
    : { translateX: (1 - scale) * pivotX, translateY: (1 - scale) * pivotY }
  return [
    { translateX: translate.translateX || 0 },
    { translateY: translate.translateY + dragY || 0 },
    { scale },
    { scaleX: jellyScaleX * (1 + MENU_ENTRANCE_WOBBLE_SCALE * wobble) },
    { scaleY: jellyScaleY * (1 - MENU_ENTRANCE_WOBBLE_SCALE * wobble) },
  ]
}
