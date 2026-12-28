import { type ReactNode } from 'react'
import Animated from 'react-native-reanimated'
import { useQueueRowEntrance } from './useQueueRowEntrance'

/**
 * Cold-open cascade wrapper of one queue row: mounts the row inside a single
 * animated view whose opacity fades in after the row's staggered delay. Rows
 * stay mounted and focusable throughout (no pointer/focus toggling).
 * @param root0 - Wrapper props.
 * @param root0.children - The queue row.
 * @param root0.index - Row index used for the stagger delay.
 * @param root0.isActive - Whether the queue surface is open/in flight.
 */
export const QueueRowCascade = ({
  children,
  index,
  isActive = true,
}: {
  children: ReactNode
  index: number
  isActive?: boolean
}) => {
  const entranceStyle = useQueueRowEntrance(index, true, isActive)

  return <Animated.View style={entranceStyle}>{children}</Animated.View>
}
