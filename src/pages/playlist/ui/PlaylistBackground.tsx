import { StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { DarkScrim } from 'shared/ui'
import { useColorCrossfade } from '../lib/useColorCrossfade'

/**
 * Page background: the color the previous frame showed, with the incoming color
 * crossfading in over it, plus the shared dark scrim over the whole page. On the
 * first frame of an unknown artwork the base is the dark pre-palette neutral, so
 * a cold start fades up from black; a later color change (pending resolved,
 * playlist switched in place) blends the old color into the new one and never
 * passes through the dark base. The scrim sits above the crossfade and below all
 * content: one flat darkening, never recomputed per artwork.
 * @param props - Resolved page background color.
 * @param props.backgroundColor - Artwork dominant / brand / pending base.
 */
export const PlaylistBackground = ({ backgroundColor }: { backgroundColor: string }) => {
  const { baseColor, style: fadeStyle } = useColorCrossfade(backgroundColor)

  return (
    <View pointerEvents='none' style={[StyleSheet.absoluteFill, { backgroundColor: baseColor }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor }, fadeStyle]} />
      <DarkScrim />
    </View>
  )
}
