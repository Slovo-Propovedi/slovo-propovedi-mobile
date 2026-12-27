import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import Animated, { type SharedValue } from 'react-native-reanimated'
import { useExpandInverseScaleStyle } from './useExpandInverseScaleStyle'

const styles = StyleSheet.create({
  center: { transformOrigin: 'top center' },
  layer: { ...StyleSheet.absoluteFill },
  left: { transformOrigin: 'top left' },
  right: { transformOrigin: 'top right' },
})

/**
 * One fullscreen-sized header cluster layer carrying the inverse of the
 * container flight scale. The corner origin pins the cluster to its side of the
 * current sheet box (left cluster to the box's left edge, right cluster to the
 * box's right edge, the centered grabber to the box's centre) while the
 * compensation keeps controls at their natural 1:1 size.
 * @param root0 - Layer props.
 * @param root0.children - Header controls belonging to this cluster.
 * @param root0.origin - Transform origin preset (side or centre corner).
 * @param root0.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const HeaderClusterLayer = ({
  children,
  origin,
  progress,
}: {
  children: ReactNode
  origin: 'center' | 'left' | 'right'
  progress: SharedValue<number>
}) => {
  const compensationStyle = useExpandInverseScaleStyle(progress)

  return (
    <Animated.View
      pointerEvents='box-none'
      style={[styles.layer, styles[origin], compensationStyle]}
    >
      {children}
    </Animated.View>
  )
}
