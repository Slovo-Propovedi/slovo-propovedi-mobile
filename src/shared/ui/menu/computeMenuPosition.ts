import { MENU_CONTENT_INSET } from './menuConstants'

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
export const computeMenuPosition = (
  anchor: { height: number; width: number; x: number; y: number },
  menuSize: { height: number; width: number },
  windowSize: { height: number; width: number },
  gap: number,
  placement: MenuPlacement = 'above',
): MenuPosition => {
  const fitsAbove = anchor.y >= menuSize.height + gap
  const fitsBelow = windowSize.height - anchor.y - anchor.height >= menuSize.height + gap
  const opensAbove = placement === 'above' ? fitsAbove : !fitsBelow
  const preferredTop = opensAbove
    ? anchor.y - menuSize.height - gap
    : anchor.y + anchor.height + gap
  // Menu right edge sits MENU_CONTENT_INSET past the anchor right edge, so the
  // divider right end (inset inside the surface) lands on the anchor right edge.
  const preferredRight = windowSize.width - anchor.x - anchor.width - MENU_CONTENT_INSET

  const top = clamp(preferredTop, gap, windowSize.height - menuSize.height - gap)
  const right = clamp(preferredRight, gap, windowSize.width - menuSize.width - gap)

  return { right, top }
}
