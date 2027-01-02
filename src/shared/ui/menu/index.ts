export { AnchoredDropdown } from './AnchoredDropdown'
export { type AnchorRect, measureAnchorRect } from './anchorRect'
export { computeMenuPosition, getMenuEffectiveMaxHeight } from './computeMenuPosition'
export type { MenuPanGesture } from './createMenuPanGesture'
export {
  getMenuMaxWidth,
  getMenuTouchGlowSize,
  MENU_CONTENT_INSET,
  MENU_FOCUS_RING_INSET,
  MENU_ITEM_CONTENT_EXTRA_INSET,
  MENU_TOUCH_GLOW_SIZE_RATIO,
} from './menuConstants'
export { MenuDropdown } from './MenuDropdown'
export {
  ENTYPO_DOTS_RIGHT_BEARING_EM,
  getDotsGlyphInset,
  getGlyphContentInset,
  getTouchTargetGlyphInset,
  MCI_DOTS_RIGHT_BEARING_EM,
  MENU_GRID_HORIZONTAL_PADDING,
} from './menuGeometry'
export { MenuGlassBody } from './MenuGlassBody'
export { MenuGroupDivider } from './MenuGroupDivider'
export { hyphenateMenuTileLabel } from './menuLabelHyphens'
export { MenuPrimaryGrid } from './MenuPrimaryGrid'
export { MenuTouchGlow } from './MenuTouchGlow'
export { MenuTrigger } from './MenuTrigger'
export type { MenuItem } from './menuTypes'
// MenuDropdownModel is a spare public type pending its first external consumer;
// marked @public so knip keeps it until that import lands.
/** @public */
export type { MenuDropdownModel } from './menuTypes'
export type { MenuPrimaryAction } from './menuTypes'
export { getMenuViewport } from './menuViewport'
export { useMenuAnimations } from './useMenuAnimations'
export { useMenuPresence } from './useMenuPresence'
export { useMenuSurfaceInputs } from './useMenuSurfaceInputs'
export { useMenuTriggerFade } from './useMenuTriggerFade'
