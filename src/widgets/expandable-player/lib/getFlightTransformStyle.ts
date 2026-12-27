import { type SharedValue } from 'react-native-reanimated'
import { getEffectiveKeyboardLift, keyboardBottomInsetSv } from 'shared/ui/layout'
import {
  type ContainerTransform,
  type ContainerTransformChannels,
  getContainerTransformStyle,
} from './getContainerTransformStyle'

/**
 * Shared transform-model worklet source for the content container and the SVG
 * flight glass. Both read the same pre-paint channels and keyboard lift, so
 * the glass silhouette stays in lockstep with the content on the transform
 * fast path. Subscribes to the heal tick (Issue #63) so a re-apply write
 * re-runs the worklet natively with no layout props involved.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param channels - Shared pre-paint window geometry channels.
 * @param reapplyTick - Alternating heal tick written by `forceGeometryReapply`.
 */
export const getFlightTransformStyle = (
  progress: number,
  channels: ContainerTransformChannels,
  reapplyTick: SharedValue<number>,
): { transform: ContainerTransform } => {
  'worklet'
  void reapplyTick.value
  const transform = getContainerTransformStyle(progress, channels)
  const lift = progress > 0 ? 0 : getEffectiveKeyboardLift(keyboardBottomInsetSv.value)
  if (lift === 0) return { transform }

  return {
    transform: [
      transform[0],
      { translateY: transform[1].translateY + lift },
      transform[2],
      transform[3],
    ],
  }
}
