import { StyleSheet } from 'react-native'
import { MENU_MAX_WIDTH } from 'shared/ui/menu'
import { COLORS, FONT_SIZES, INDENTS } from 'shared/ui/theme'

const ICON_SIZE = 24
const ICON_MARGIN_RIGHT = 12
const SECONDARY_MARGIN_TOP = 2
// Compact single-line row + touch target mirror MenuDropdownItem (24px icon +
// 10px vertical padding = 44px): the player menu keeps its own accessibility
// labels and selected state, which MenuDropdownItem does not accept.
const COMPACT_ROW_PADDING_VERTICAL = 10
const MIN_TOUCH_TARGET = 44

// Row metrics mirror the shared MenuDropdownItem (24px icon column, 16px row
// padding, 12/16px titles): the player menu keeps its own accessibility labels
// and selected state, which MenuDropdownItem does not accept.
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
    // Same width cap as the kernel dropdown: long labels wrap at 320.
    maxWidth: MENU_MAX_WIDTH,
    minWidth: 180,
    // Clips content (and the touch glow) to the animated corner radius; the
    // radius itself is applied by the animated style (droplet/jelly morph).
    overflow: 'hidden',
  },
  menuRow: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: INDENTS.medium,
    paddingVertical: INDENTS.medium,
  },
  menuRowCompact: {
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: COMPACT_ROW_PADDING_VERTICAL,
  },
  menuRowDisabled: { opacity: 0.5 },
  menuRowSecondary: {
    fontSize: FONT_SIZES.sm,
    marginTop: SECONDARY_MARGIN_TOP,
  },
  menuRowText: { fontSize: FONT_SIZES.md },
  menuWrapper: {
    alignSelf: 'flex-end',
    bottom: '100%',
    minWidth: 180,
    // Clip content while the surface scales. 'hidden' (not 'scroll') — on web
    // 'scroll' forces permanent empty scrollbars on both axes.
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
    zIndex: 1,
  },
  textColumn: { flex: 1 },
})
