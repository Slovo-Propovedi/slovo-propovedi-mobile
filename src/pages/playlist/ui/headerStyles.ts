import { StyleSheet } from 'react-native'
import { SLIDER_REST_INSET } from 'shared/ui'
import { FONT_SIZES, INDENTS, type ThemeColors } from 'shared/ui/theme'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'

export const createHeaderStyles = (palette: ArtworkPaletteResult, theme: ThemeColors) =>
  StyleSheet.create({
    divider: {
      borderTopColor: palette.colors?.separator ?? theme.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      marginHorizontal: SLIDER_REST_INSET,
      marginTop: INDENTS.medium,
    },
    info: {
      paddingBottom: INDENTS.medium,
    },
    title: {
      color: palette.colors?.text ?? theme.text,
      fontSize: FONT_SIZES.h1,
      fontWeight: '700',
      paddingHorizontal: INDENTS.medium,
      paddingTop: INDENTS.low,
      textAlign: 'center',
    },
  })
