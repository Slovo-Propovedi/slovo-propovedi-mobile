import { StyleSheet } from 'react-native'
import { FONT_SIZES, MIN_TOUCH_TARGET, type ThemeColors } from 'shared/ui/theme'

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    centered: {
      alignItems: 'center',
      backgroundColor: theme.background,
      flex: 1,
      justifyContent: 'center',
    },
    emptyText: {
      color: theme.textMuted,
      fontSize: FONT_SIZES.md,
    },
  })

const MENU_BUTTON_SIZE = 44
// The largest glyph that still clears the 48 dp button boxes and the 48 dp
// capsule (7 dp above and below a 34 dp glyph). The boxes keep their size;
// only the icon grows, so the pill stays the same width.
export const HEADER_ICON_SIZE = 34

export const screenStyles = StyleSheet.create({
  page: { flex: 1 },
  transparentList: { backgroundColor: 'transparent' },
})

export const headerMenuButtonStyles = StyleSheet.create({
  button: {
    alignItems: 'center',
    height: MENU_BUTTON_SIZE,
    justifyContent: 'center',
    width: MENU_BUTTON_SIZE,
  },
  // The header menu trigger matches the queue rows' menu button box.
  menuTrigger: {
    alignItems: 'center',
    height: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    width: MIN_TOUCH_TARGET,
  },
})
