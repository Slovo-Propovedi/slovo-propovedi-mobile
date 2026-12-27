import { type SharedValue, withTiming } from 'react-native-reanimated'
import { COLLAPSE_DURATION_MS, EXPAND_DURATION_MS } from './expandDurations'

/**
 * Animates the expand/collapse progress to a resting end. Both pan gestures use
 * it, so a cancelled drag settles exactly like a completed one instead of
 * freezing the sheet mid-flight under the binary opacity contract. A value that
 * already rests at the target is left untouched, so the settle stays idempotent.
 * Worklet-safe: called directly from the gesture handlers.
 * @param progress - Expand/collapse progress shared value.
 * @param target - Resting end: 0 (pill) or 1 (fullscreen sheet).
 */
export const settleProgress = (progress: SharedValue<number>, target: 0 | 1) => {
  'worklet'
  if (progress.value === target) return

  progress.value = withTiming(
    target,
    {
      duration: target === 1 ? EXPAND_DURATION_MS : COLLAPSE_DURATION_MS,
    },
    finished => {
      'worklet'
      if (finished) progress.value = target
    },
  )
}
