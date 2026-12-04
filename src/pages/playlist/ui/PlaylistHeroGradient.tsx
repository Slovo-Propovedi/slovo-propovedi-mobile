import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import {
  getHeroGradientColors,
  HERO_GRADIENT_LOCATIONS,
  HERO_GRADIENT_OVERLAP,
} from '../lib/heroGradient'
import { useColorCrossfade } from '../lib/useColorCrossfade'
const OVERLAP_STYLE = { bottom: -HERO_GRADIENT_OVERLAP } as const

/**
 * Hero info gradient. It starts with a few pixels of solid page color, then
 * fades that same color uniformly to full transparency — the page fill (the
 * cover's bottom color) visually continues upward over the blurred artwork, so
 * no boundary or foreign hue appears at the seam. The solid stop overlaps the
 * solid zone by one medium inset, so the page color grows out of the ramp
 * instead of meeting the fill at an edge; the geometry of the content does not
 * move. The previous gradient stays beneath the incoming one and the new stops
 * fade in over 200 ms, so a color change is a color-to-color blend; only the
 * pending palette fades up from the dark neutral. The page background and the
 * gradient share one crossfade clock.
 * @param props - Resolved page background color.
 * @param props.bottomColor - Cover bottom-strip color that paints the page and
 *   the gradient.
 */
export const PlaylistHeroGradient = ({ bottomColor }: { bottomColor: string }) => {
  const { baseColor, style: fadeStyle } = useColorCrossfade(bottomColor)

  return (
    <>
      <LinearGradient
        pointerEvents='none'
        locations={HERO_GRADIENT_LOCATIONS}
        colors={getHeroGradientColors(baseColor)}
        style={[StyleSheet.absoluteFill, OVERLAP_STYLE]}
      />
      <Animated.View
        pointerEvents='none'
        style={[StyleSheet.absoluteFill, OVERLAP_STYLE, fadeStyle]}
      >
        <LinearGradient
          style={StyleSheet.absoluteFill}
          locations={HERO_GRADIENT_LOCATIONS}
          colors={getHeroGradientColors(bottomColor)}
        />
      </Animated.View>
    </>
  )
}
