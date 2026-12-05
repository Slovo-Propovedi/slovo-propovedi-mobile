import { StyleSheet } from 'react-native'
import { SLIDER_REST_INSET } from 'shared/ui'
import { FONT_SIZES, INDENTS } from 'shared/ui/theme'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'

// How far the title and controls row overlap the blurred cover: the info block
// reads over the cover's tinted bottom band, so the hero stays compact. The
// fade itself is a band inside the cover frame (PlaylistHeroGradient), not this
// zone.
const HERO_INFO_BLEED = 64

export const createHeaderStyles = (palette: ArtworkPaletteResult) =>
  StyleSheet.create({
    divider: {
      borderTopColor: palette.colors.separator,
      borderTopWidth: StyleSheet.hairlineWidth,
      marginHorizontal: SLIDER_REST_INSET,
      marginTop: INDENTS.medium,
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
    titleZone: {
      marginTop: -HERO_INFO_BLEED,
      position: 'relative',
    },
  })
