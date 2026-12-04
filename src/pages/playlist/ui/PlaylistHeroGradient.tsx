import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import {
  getHeroGradientColors,
  HERO_GRADIENT_LOCATIONS,
  HERO_GRADIENT_OVERLAP,
} from '../lib/heroGradient'
import { useGradientCrossfade } from '../lib/useColorCrossfade'
const OVERLAP_STYLE = { bottom: -HERO_GRADIENT_OVERLAP } as const

/**
 * Hero info gradient. It leads in from the blurred artwork into the solid page
 * primary over a short lead-in, holds the primary as one solid block through the
 * title and the top of the controls row and past the cover seam, then ramps into
 * the page bottom color — so the solid color block and the gradient meet without
 * a seam, and the gradient's trailing stop matches the list background. The
 * solid stop overlaps the solid zone by one medium inset, so the palette color
 * grows out of the ramp instead of meeting the fill at an edge; the geometry of
 * the content does not move. The previous gradient stays beneath the incoming one
 * and the new stops fade in over 200 ms, so a color change is a color-to-color
 * blend; only the pending palette fades up from the dark neutral.
 * @param props - Resolved solid primary and page bottom colors.
 * @param props.bottomColor - Cover bottom-strip color that paints the page.
 * @param props.primaryColor - Cover primary color that the solid block uses.
 */
export const PlaylistHeroGradient = ({
  bottomColor,
  primaryColor,
}: {
  bottomColor: string
  primaryColor: string
}) => {
  const { baseColors, style: fadeStyle } = useGradientCrossfade(primaryColor, bottomColor)
  const [basePrimaryColor, baseBottomColor] = baseColors

  return (
    <>
      <LinearGradient
        pointerEvents='none'
        locations={HERO_GRADIENT_LOCATIONS}
        style={[StyleSheet.absoluteFill, OVERLAP_STYLE]}
        colors={getHeroGradientColors(basePrimaryColor, baseBottomColor)}
      />
      <Animated.View
        pointerEvents='none'
        style={[StyleSheet.absoluteFill, OVERLAP_STYLE, fadeStyle]}
      >
        <LinearGradient
          style={StyleSheet.absoluteFill}
          locations={HERO_GRADIENT_LOCATIONS}
          colors={getHeroGradientColors(primaryColor, bottomColor)}
        />
      </Animated.View>
    </>
  )
}
