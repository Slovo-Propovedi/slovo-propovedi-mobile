import { StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useColorCrossfade } from '../lib/useColorCrossfade'

/**
 * Page background: the color the previous frame showed, with the incoming color
 * crossfading in over it. On the first frame of an unknown artwork the base is
 * the dark pre-palette neutral, so a cold start fades up from black; a later
 * color change (pending resolved, playlist switched in place) blends the old
 * color into the new one and never passes through the dark base. The raw dominant
 * is painted as-is: the blurred cover keeps the artwork's true colors, so no
 * darkening or lightening layer sits above it.
 * @param props - Resolved page background color.
 * @param props.backgroundColor - Artwork dominant / brand / pending base.
 */
export const PlaylistBackground = ({ backgroundColor }: { backgroundColor: string }) => {
  const { baseColor, style: fadeStyle } = useColorCrossfade(backgroundColor)

  return (
    <View pointerEvents='none' style={[StyleSheet.absoluteFill, { backgroundColor: baseColor }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor }, fadeStyle]} />
    </View>
  )
}
