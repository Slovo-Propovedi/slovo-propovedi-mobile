import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { getHeroGradientColors } from '../lib/heroGradient'
import { PRE_PALETTE_BACKGROUND } from '../lib/useArtworkPalette'
import { useBackgroundCrossfade } from '../lib/useBackgroundCrossfade'

/**
 * Hero info gradient. It ramps from clear (the blurred artwork shows through the
 * seam) to the resolved background at the bottom of the controls row. A dark
 * gradient sits underneath and the resolved gradient fades in on top with the
 * same crossfade as the page background, so the palette arrival blends on both
 * layers instead of popping at the gradient's solid edge.
 * @param props - Resolved page background color.
 * @param props.backgroundColor - Artwork dominant / brand / pending base.
 */
export const PlaylistHeroGradient = ({ backgroundColor }: { backgroundColor: string }) => {
  const fadeStyle = useBackgroundCrossfade(backgroundColor)

  return (
    <>
      <LinearGradient
        pointerEvents='none'
        style={StyleSheet.absoluteFill}
        colors={getHeroGradientColors(PRE_PALETTE_BACKGROUND)}
      />
      <Animated.View pointerEvents='none' style={[StyleSheet.absoluteFill, fadeStyle]}>
        <LinearGradient
          style={StyleSheet.absoluteFill}
          colors={getHeroGradientColors(backgroundColor)}
        />
      </Animated.View>
    </>
  )
}
