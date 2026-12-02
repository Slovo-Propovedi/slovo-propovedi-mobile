import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import {
  getHeroGradientColors,
  HERO_GRADIENT_LOCATIONS,
  HERO_GRADIENT_OVERLAP,
} from '../lib/heroGradient'
import { PRE_PALETTE_BACKGROUND } from '../lib/useArtworkPalette'
import { useBackgroundVeilFade } from '../lib/useBackgroundCrossfade'

const OVERLAP_STYLE = { bottom: -HERO_GRADIENT_OVERLAP } as const

/**
 * Hero info gradient. The resolved gradient ramps from clear (the blurred
 * artwork shows through the seam) to the resolved background below the controls
 * row: its solid stop overlaps the solid zone by one medium inset, so the
 * palette color grows out of the ramp without a seam instead of meeting it at
 * an edge. Its translucent mid stops blend the artwork into the palette color
 * instead of compositing over a dark base. A dark veil with the same stops sits
 * on top and fades out with the page crossfade clock, keeping the pending dark
 * look before the palette arrives.
 * @param props - Resolved page background color.
 * @param props.backgroundColor - Artwork dominant / brand / pending base.
 */
export const PlaylistHeroGradient = ({ backgroundColor }: { backgroundColor: string }) => {
  const veilStyle = useBackgroundVeilFade(backgroundColor)

  return (
    <>
      <LinearGradient
        pointerEvents='none'
        locations={HERO_GRADIENT_LOCATIONS}
        colors={getHeroGradientColors(backgroundColor)}
        style={[StyleSheet.absoluteFill, OVERLAP_STYLE]}
      />
      <Animated.View
        pointerEvents='none'
        style={[StyleSheet.absoluteFill, OVERLAP_STYLE, veilStyle]}
      >
        <LinearGradient
          style={StyleSheet.absoluteFill}
          locations={HERO_GRADIENT_LOCATIONS}
          colors={getHeroGradientColors(PRE_PALETTE_BACKGROUND)}
        />
      </Animated.View>
    </>
  )
}
