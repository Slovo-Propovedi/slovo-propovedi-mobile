import { StyleSheet } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { useOrientationInsets } from 'shared/ui/layout'
import { getFlightEndOpacity } from '../../lib/getFlightEndOpacity'
import { PlayerEdgeFades } from '../FullscreenContent/PlayerEdgeFades'

// Readability edge fades mounted with the sheet from the first commit: hidden
// through the body of the flight, ramping in on the final window only. The
// layer sits below the persistent cover and the fullscreen content, so no
// opaque dark layer ever covers the cover or its text mid-flight.
export const PlayerEdgeFadesLayer = ({ progress }: { progress: SharedValue<number> }) => {
  const insets = useOrientationInsets()
  const opacityStyle = useAnimatedStyle(() => ({
    opacity: getFlightEndOpacity(progress.value),
  }))

  return (
    <Animated.View pointerEvents='none' style={[StyleSheet.absoluteFill, opacityStyle]}>
      <PlayerEdgeFades insets={insets} />
    </Animated.View>
  )
}
