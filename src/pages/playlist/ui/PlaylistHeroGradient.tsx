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
 * Hero info gradient. The resolved gradient ramps from clear (the blurred
 * artwork shows through the seam) to the resolved background below the controls
 * row: its solid stop overlaps the solid zone by one medium inset, so the
 * palette color grows out of the ramp without a seam instead of meeting it at
 * an edge. Its stops are the page color as it reads under the shared `DarkScrim`
 * (the gradient paints that scrimmed color instead of adding a second scrim),
 * and its translucent mid stops blend the artwork into the palette color
 * instead of compositing over a dark base. The previous gradient stays beneath
 * the incoming one and the new stops fade in over 200 ms, so a color change is a
 * color-to-color blend; only the pending palette fades up from the dark neutral.
 * @param props - Resolved page background color.
 * @param props.backgroundColor - Artwork dominant / brand / pending base.
 */
export const PlaylistHeroGradient = ({ backgroundColor }: { backgroundColor: string }) => {
  const { baseColor, style: fadeStyle } = useColorCrossfade(backgroundColor)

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
          colors={getHeroGradientColors(backgroundColor)}
        />
      </Animated.View>
    </>
  )
}
