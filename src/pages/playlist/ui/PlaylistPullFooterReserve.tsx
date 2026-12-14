import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { clampPullTranslation } from '../lib/searchPillStretch'

/**
 * Scroll-room reserve at the list end while the content stays pulled down. Rows
 * are drawn translated by `contentPull`, but a transform does not grow the
 * scroll content; this footer of the same clamped height lets the last row
 * scroll fully above the bottom chrome, and shrinks to zero as the pill closes.
 * @param root0 - Component props.
 * @param root0.contentPull - Frozen downward translation of the content.
 * @param root0.reserveHeight - Cover top reserve: the translation ceiling.
 */
export const PlaylistPullFooterReserve = ({
  contentPull,
  reserveHeight,
}: {
  contentPull: SharedValue<number>
  reserveHeight: number
}) => {
  const reserveStyle = useAnimatedStyle(() => ({
    height: clampPullTranslation(contentPull.value, reserveHeight),
  }))

  return <Animated.View style={reserveStyle} />
}
