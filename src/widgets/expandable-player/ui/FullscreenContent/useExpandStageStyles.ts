import { useMemo } from 'react'
import { type ViewStyle } from 'react-native'
import {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated'
import {
  getExpandSecondaryOpacity,
  getExpandTitlePose,
  getExpandTransportPose,
} from '../../lib/expandStages'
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
 * Fade + scale + lift of the title block during the staged expand.
 */
export const useExpandTitleStyle = (): AnimatedStyle<ViewStyle> => {
  const staging = useExpandStaging()

  return useAnimatedStyle(() => {
    if (!staging) return {}
    const pose = getExpandTitlePose(staging.progress.value, staging.reducedMotion)

    return {
      opacity: pose.opacity,
      transform: [{ translateY: pose.translateY }, { scale: pose.scale }],
    }
  })
}

/**
 * Fade + scale + shift of the transport row during the staged expand.
 */
export const useExpandTransportStyle = (): AnimatedStyle<ViewStyle> => {
  const staging = useExpandStaging()

  return useAnimatedStyle(() => {
    if (!staging) return {}
    const pose = getExpandTransportPose(staging.progress.value, staging.reducedMotion)

    return {
      opacity: pose.opacity,
      transform: [{ translateY: pose.translateY }, { scale: pose.scale }],
    }
  })
}

/**
 * Quick opacity reveal of the remaining controls after the lead elements land.
 */
export const useExpandSecondaryStyle = (): AnimatedStyle<ViewStyle> => {
  const staging = useExpandStaging()

  return useAnimatedStyle(() => ({
    opacity: staging ? getExpandSecondaryOpacity(staging.progress.value, staging.reducedMotion) : 1,
  }))
}
