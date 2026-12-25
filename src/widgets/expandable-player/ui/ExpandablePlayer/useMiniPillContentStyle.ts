import { type SharedValue, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated'
import { getExpandPillContentOpacity } from '../../lib/expandStages'

/**
 * Early smooth fade of the mini pill's own title/transport while the expanding
 * sheet takes over; a progress-tied fade instead of the same-commit vanish the
 * opaque sheet used to cause. Reverses on collapse.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const useMiniPillContentStyle = (progress: SharedValue<number>) => {
  const reducedMotion = useReducedMotion()

  return useAnimatedStyle(() => ({
    opacity: getExpandPillContentOpacity(progress.value, reducedMotion),
  }))
}
