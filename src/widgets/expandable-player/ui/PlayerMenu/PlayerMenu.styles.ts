import { StyleSheet } from 'react-native'
import { MENU_CONTENT_INSET, MENU_ITEM_CONTENT_EXTRA_INSET } from 'shared/ui/menu'
import { COLORS, FONT_SIZES, INDENTS } from 'shared/ui/theme'

// Gap between the anchored menu and its anchor, shared by position and height cap.
export const MENU_GAP = 4

const ICON_SIZE = 24
const ICON_MARGIN_RIGHT = 12
const SECONDARY_MARGIN_TOP = 2
// Compact single-line row + touch target mirror MenuDropdownItem (24px icon +
// 10px vertical padding = 44px): the player menu keeps its own accessibility
// labels and selected state, which MenuDropdownItem does not accept.
const COMPACT_ROW_PADDING_VERTICAL = 10
const MIN_TOUCH_TARGET = 44

// Row metrics mirror the shared MenuDropdownItem (24px icon column, 20px
// content inset, 12px icon gap): the player menu keeps its own accessibility
// labels and selected state, which MenuDropdownItem does not accept.
export const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: COLORS.black,
    position: 'absolute',
    zIndex: 1,
  },
  // Fallback span before the anchor is measured (the real inset is derived from
  // the anchor rect and the window in PlayerMenuSheet).
  backdropFallbackInset: {
    bottom: -999,
    left: -999,
    right: -999,
    top: -999,
  },
  backdropPressable: { flex: 1 },
  iconColumn: {
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: ICON_MARGIN_RIGHT,
    width: ICON_SIZE,
  },
  menuContainer: {
    // Width/height caps are applied dynamically from the viewport by
    // PlayerMenuContent (same 70%-of-width cap + height ceiling as
    // the kernel dropdown), so long labels wrap inside the surface.
    minWidth: 180,
    // Clips content (and the touch glow) to the animated corner radius; the
    // radius itself is applied by the animated style (droplet/jelly morph).
    overflow: 'hidden',
    // Uniform vertical content inset (top/bottom); rows carry the horizontal one.
    paddingVertical: MENU_CONTENT_INSET,
  },
  // User ref: the extra inset applies on all four sides of each item, so the
  // row content stays narrower than the divider span (same as MenuDropdownItem).
  menuRow: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: MENU_CONTENT_INSET + MENU_ITEM_CONTENT_EXTRA_INSET,
    paddingVertical: INDENTS.medium + MENU_ITEM_CONTENT_EXTRA_INSET,
  },
  menuRowCompact: {
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: COMPACT_ROW_PADDING_VERTICAL + MENU_ITEM_CONTENT_EXTRA_INSET,
  },
  menuRowDisabled: { opacity: 0.5 },
  // User ref: the menu edge gap equals MENU_CONTENT_INSET only — the painted
  // container's vertical inset covers it, so an edge row drops its own side.
  menuRowFirst: { paddingTop: 0 },
  menuRowLast: { paddingBottom: 0 },
  menuRowSecondary: {
    fontSize: FONT_SIZES.sm,
    marginTop: SECONDARY_MARGIN_TOP,
  },
  menuRowText: { fontSize: FONT_SIZES.md },
  menuWrapper: {
    alignSelf: 'flex-end',
    bottom: '100%',
    // Follows the painted surface (its own minWidth 180) so the shape morph
    // keeps the wrapper box equal to the animated surface box.
    // Clip content while the surface morphs. 'hidden' (not 'scroll') — on web
    // 'scroll' forces permanent empty scrollbars on both axes.
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
    zIndex: 1,
  },
  textColumn: { flex: 1 },
})
