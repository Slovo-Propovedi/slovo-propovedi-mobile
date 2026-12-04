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
 * Hero info gradient. It starts with a few pixels of solid page primary, then
 * fades that same primary uniformly to full transparency — the page fill
 * (the cover's bottom color) shows through the transparent tail, so the
 * artwork/primary reads as fading into the page below. The solid stop overlaps
 * the solid zone by one medium inset, so the palette color grows out of the
 * ramp instead of meeting the fill at an edge; the geometry of the content does
 * not move. The previous gradient stays beneath the incoming one and the new
 * stops fade in over 200 ms, so a color change is a color-to-color blend; only
 * the pending palette fades up from the dark neutral. The pair still drives the
 * shared crossfade clock, while only the primary feeds the stops.
 * @param props - Resolved solid primary and page bottom colors.
 * @param props.bottomColor - Cover bottom-strip color that paints the page.
 * @param props.primaryColor - Cover primary color that the gradient fades out.
 */
export const PlaylistHeroGradient = ({
  bottomColor,
  primaryColor,
}: {
  bottomColor: string
  primaryColor: string
}) => {
  const { baseColors, style: fadeStyle } = useGradientCrossfade(primaryColor, bottomColor)
  const [basePrimaryColor] = baseColors

  return (
    <>
      <LinearGradient
        pointerEvents='none'
        locations={HERO_GRADIENT_LOCATIONS}
        style={[StyleSheet.absoluteFill, OVERLAP_STYLE]}
        colors={getHeroGradientColors(basePrimaryColor)}
      />
      <Animated.View
        pointerEvents='none'
        style={[StyleSheet.absoluteFill, OVERLAP_STYLE, fadeStyle]}
      >
        <LinearGradient
          style={StyleSheet.absoluteFill}
          locations={HERO_GRADIENT_LOCATIONS}
          colors={getHeroGradientColors(primaryColor)}
        />
      </Animated.View>
    </>
  )
}
