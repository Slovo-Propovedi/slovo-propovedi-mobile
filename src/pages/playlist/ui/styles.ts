import { StyleSheet } from 'react-native'
import { FONT_SIZES, type ThemeColors } from 'shared/ui/theme'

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
// One visual step up from the previous 22/24 glyphs. The button boxes keep their
// size; only the icon grows, so the pill stays the same width.
export const HEADER_ICON_SIZE = 26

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
})
