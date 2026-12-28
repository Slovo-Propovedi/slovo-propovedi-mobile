import { useEffect } from 'react'
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated'
import { getQueueRowEntranceDelay, QUEUE_ROW_FADE_MS } from './queueRowEntrance'

/**
 * Fade-in style of one queue row during the cold-open cascade. The row starts
 * transparent and fades to full opacity after its staggered delay, driven by
 * one shared value on the UI thread; reduced motion and warmed opens keep it
 * at full opacity with no animation work.
 * @param index - Row index in the continuation queue (0-based).
 * @param isCascade - Whether this open uses the cold cascade.
 * @param isActive - Whether the queue surface is open/in flight (starts the stagger).
 */
export const useQueueRowEntrance = (index: number, isCascade: boolean, isActive = true) => {
  const reducedMotion = useReducedMotion()
  const isAnimated = isCascade && !reducedMotion
  const opacity = useSharedValue(isAnimated ? 0 : 1)

  useEffect(() => {
    if (!isAnimated) {
      opacity.value = 1

      return
    }
    if (!isActive) return

    opacity.value = withDelay(
      getQueueRowEntranceDelay(index),
      withTiming(1, { duration: QUEUE_ROW_FADE_MS }),
    )
  }, [index, isAnimated, isActive, opacity])

  return useAnimatedStyle(() => ({ opacity: opacity.value }))
}
