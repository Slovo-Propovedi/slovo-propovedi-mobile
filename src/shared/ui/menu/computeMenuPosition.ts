import { MENU_GRID_HORIZONTAL_PADDING } from './menuGeometry'

export type MenuPlacement = 'above' | 'below'

export interface MenuPosition {
  right: number
  top: number
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

// Absolute height ceiling in px regardless of how tall the viewport is: on
// tablets/desktop a menu should not stretch down the whole screen.
export const MENU_MAX_HEIGHT_ABSOLUTE = 700

// Both gap margins (top + bottom) are reserved so the capped menu keeps the
// same inset the position clamp already guarantees; never taller than the
// absolute ceiling (user ref: capped height with inner scroll beyond it).
export const getMenuEffectiveMaxHeight = (viewport: { height: number }, gap: number): number =>
  Math.min(viewport.height - 2 * gap, MENU_MAX_HEIGHT_ABSOLUTE)

// Pure geometry: given the anchor rect (viewport coords), the measured menu
// size and the window size, returns the absolute top/right that keeps the menu
// fully inside the window with a `gap` margin on every edge. By default the menu
// prefers to open above the anchor and flips below when there is not enough
// room; `placement: 'below'` (e.g. a top-bar profile button) prefers opening
// below and only flips above when the menu cannot fit below.
// `anchorContentInset` is the distance from the anchor button's right edge to
// its trigger glyph's right edge; the grid right edge (menu right edge minus
// the grid horizontal padding) lands on that glyph edge, so the divider right
// end (inset MENU_CONTENT_INSET) sits MENU_GRID_OUTSET left of it.
export const computeMenuPosition = (
  anchor: { height: number; width: number; x: number; y: number },
  menuSize: { height: number; width: number },
  windowSize: { height: number; width: number },
  gap: number,
  placement: MenuPlacement = 'above',
  anchorContentInset = 0,
): MenuPosition => {
  const fitsAbove = anchor.y >= menuSize.height + gap
  const fitsBelow = windowSize.height - anchor.y - anchor.height >= menuSize.height + gap
  const opensAbove = placement === 'above' ? fitsAbove : !fitsBelow
  const preferredTop = opensAbove
    ? anchor.y - menuSize.height - gap
    : anchor.y + anchor.height + gap
  const preferredRight =
    windowSize.width - anchor.x - anchor.width + anchorContentInset - MENU_GRID_HORIZONTAL_PADDING

  const top = clamp(preferredTop, gap, windowSize.height - menuSize.height - gap)
  const right = clamp(preferredRight, gap, windowSize.width - menuSize.width - gap)

  return { right, top }
}
