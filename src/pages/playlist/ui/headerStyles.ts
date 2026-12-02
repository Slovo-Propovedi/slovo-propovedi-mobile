import { StyleSheet } from 'react-native'
import { SLIDER_REST_INSET } from 'shared/ui'
import { FONT_SIZES, INDENTS } from 'shared/ui/theme'
import { getTitleScrimColor } from '../lib/heroGradient'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'

// How far the hero ramp reaches into the blurred cover: enough to cross the
// seam and run through the title, so the solid dominant starts below the play
// row instead of at the cover edge.
const HERO_GRADIENT_BLEED = 64

export const createHeaderStyles = (palette: ArtworkPaletteResult) =>
  StyleSheet.create({
    divider: {
      borderTopColor: palette.colors.separator,
      borderTopWidth: StyleSheet.hairlineWidth,
      marginHorizontal: SLIDER_REST_INSET,
      marginTop: INDENTS.medium,
    },
    gradientZone: {
      marginTop: -HERO_GRADIENT_BLEED,
      position: 'relative',
    },
    solidZone: {
      paddingBottom: INDENTS.medium,
    },
    title: {
      color: palette.colors.text,
      fontSize: FONT_SIZES.h1 - 1,
      fontWeight: '700',
      paddingHorizontal: INDENTS.medium,
      paddingTop: INDENTS.low,
      textAlign: 'center',
    },
    titleScrim: {
      backgroundColor: getTitleScrimColor(palette.colors.isDark),
    },
  })
