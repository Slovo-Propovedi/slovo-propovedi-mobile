import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { COLORS } from 'shared/ui/theme'
import { samplingStyles } from './samplingStyles'

/**
 * Floating colour square of the eyedropper: follows the finger, flips at the
 * screen edges and hides while the finger is off the drawn image.
 * @param props - Shared colour, position and visibility.
 * @param props.color - Sampled `#rrggbb` colour.
 * @param props.left - Screen x of the square's top-left corner.
 * @param props.opacity - 1 while the finger is over the image, 0 otherwise.
 * @param props.top - Screen y of the square's top-left corner.
 */
export const SamplingSquare = ({
  color,
  left,
  opacity,
  top,
}: {
  color: SharedValue<string>
  left: SharedValue<number>
  opacity: SharedValue<number>
  top: SharedValue<number>
}) => {
  const style = useAnimatedStyle(() => ({
    backgroundColor: color.value,
    left: left.value,
    opacity: opacity.value,
    top: top.value,
  }))

  return (
    <Animated.View
      pointerEvents='none'
      style={[samplingStyles.square, { borderColor: COLORS.white }, style]}
    />
  )
}
