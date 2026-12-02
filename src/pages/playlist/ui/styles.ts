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
