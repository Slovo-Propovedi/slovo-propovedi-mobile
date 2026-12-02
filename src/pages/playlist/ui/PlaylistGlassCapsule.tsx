import { type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { getGlassBorder, getGlassFill } from 'shared/ui'
import { INDENTS, RADIUSES } from 'shared/ui/theme'
import { type ArtworkPaletteColors } from '../lib/paletteColors'

const DARK_TINT = 'rgba(255, 255, 255, 0.14)'
const LIGHT_TINT = 'rgba(0, 0, 0, 0.08)'

const getCapsuleColors = (colors: ArtworkPaletteColors | null, isLight: boolean) =>
  colors
    ? {
        backgroundColor: colors.isDark ? DARK_TINT : LIGHT_TINT,
        borderColor: colors.separator,
      }
    : {
        backgroundColor: getGlassFill(isLight),
        borderColor: getGlassBorder(isLight),
      }

/**
 * Translucent capsule shared by the playlist top-bar islands. It mirrors the
 * hero glass pills without a native blur (`BlurView` inside the page's own blur
 * target would recurse on Android) and tints itself from the artwork palette.
 * @param props - Capsule content and the current palette/theme.
 * @param props.children - Buttons rendered inside the capsule.
 * @param props.paletteColors - Palette colors, or `null` while none is resolved.
 * @param props.isLight - Active theme, used for the glass fallback.
 */
export const PlaylistGlassCapsule = ({
  children,
  isLight,
  paletteColors,
}: {
  children: ReactNode
  isLight: boolean
  paletteColors: ArtworkPaletteColors | null
}) => <View style={[styles.capsule, getCapsuleColors(paletteColors, isLight)]}>{children}</View>

const styles = StyleSheet.create({
  capsule: {
    alignItems: 'center',
    borderRadius: RADIUSES.round,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    paddingHorizontal: INDENTS.lowest,
    paddingVertical: INDENTS.lowest,
  },
})
