import { StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { PRE_PALETTE_BACKGROUND } from '../lib/useArtworkPalette'
import { useBackgroundCrossfade } from '../lib/useBackgroundCrossfade'

/**
 * Page background: the constant dark neutral base with the resolved color
 * crossfading in over it. The resolved color is the artwork dominant, the brand
 * orange without artwork, or the dark base while extraction is pending — so a
 * light theme never flashes white before the palette arrives.
 * @param props - Resolved page background color.
 * @param props.backgroundColor - Artwork dominant / brand / pending base.
 */
export const PlaylistBackground = ({ backgroundColor }: { backgroundColor: string }) => {
  const fadeStyle = useBackgroundCrossfade(backgroundColor)

  return (
    <View
      pointerEvents='none'
      style={[StyleSheet.absoluteFill, { backgroundColor: PRE_PALETTE_BACKGROUND }]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor }, fadeStyle]} />
    </View>
  )
}
