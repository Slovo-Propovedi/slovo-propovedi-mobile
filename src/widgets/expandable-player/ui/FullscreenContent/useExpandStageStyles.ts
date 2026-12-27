import { useMemo } from 'react'
import {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated'
import { getExpandSecondaryOpacity } from '../../lib/expandStages'
import { type ExpandStaging, useExpandStaging } from './expandStagingContext'

/**
 * Derives the staged expand state from the single expand progress: only the
 * settle flag, progress and reduced-motion flag reach the fullscreen controls
 * (the artwork flight is owned by the persistent cover layer).
 * @param progress - Expand progress (0 = mini pill, 1 = fullscreen).
 * @param isSettled - Whether the expand flight has settled.
 */
export const useExpandStagingValue = (
  progress: SharedValue<number>,
  isSettled: boolean,
): ExpandStaging => {
  const reducedMotion = useReducedMotion()

  return useMemo(
    () => ({ isSettled, progress, reducedMotion }),
    [isSettled, progress, reducedMotion],
  )
}

/**
 * Quick opacity reveal of the remaining controls after the lead elements land.
 */
export const useExpandSecondaryStyle = (): AnimatedStyle<{ opacity: number }> => {
  const staging = useExpandStaging()
  const progress = staging?.progress
  const reducedMotion = staging?.reducedMotion ?? false

  return useAnimatedStyle(() => ({
    opacity: progress ? getExpandSecondaryOpacity(progress.value, reducedMotion) : 0,
  }))
}
