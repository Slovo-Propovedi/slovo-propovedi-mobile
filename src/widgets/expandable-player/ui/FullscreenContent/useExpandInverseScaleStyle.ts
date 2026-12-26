import { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { getContainerLocalScale } from '../../lib/getContainerLocalPose'
import { getContainerTransformStyle } from '../../lib/getContainerTransformStyle'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'

/**
 * Inverse of the container's per-axis flight scale for a fullscreen content
 * group, so the group keeps its natural 1:1 visual size while the container
 * transforms around it. The caller pins the corner origin statically on the
 * animated view (`transformOrigin: 'top left'` / `'top right'` /
 * `'bottom center'` / default center). Both axes default to on; pass
 * `{ x: false }` for a vertical-only group whose width stays bound to the sheet.
 * Worklet-safe: reads the shared container transform channels on every frame.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param axes - Which axes to invert (defaults to both).
 * @param axes.x - Invert the horizontal axis.
 * @param axes.y - Invert the vertical axis.
 */
export const useExpandInverseScaleStyle = (
  progress: SharedValue<number>,
  { x: inverseX = true, y: inverseY = true }: { x?: boolean; y?: boolean } = {},
) => {
  const channels = useExpandFlightGeometry()

  return useAnimatedStyle(() => {
    const [, , { scaleX }, { scaleY }] = getContainerTransformStyle(progress.value, channels)
    const transform: Array<{ scaleX: number } | { scaleY: number }> = []
    if (inverseX) transform.push({ scaleX: getContainerLocalScale(1, scaleX) })
    if (inverseY) transform.push({ scaleY: getContainerLocalScale(1, scaleY) })

    return { transform }
  })
}
