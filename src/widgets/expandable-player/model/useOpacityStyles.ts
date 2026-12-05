import { interpolate, type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { getMiniPlayerOpacity } from '../lib/getContainerOpacity'
import { getFullscreenContentOpacity } from '../lib/getFullscreenContentOpacity'

// Opacity animated styles for the expandable player layers.
// Extracted from useExpandAnimation to keep the main hook within the 130-line limit.
export const useOpacityStyles = (progress: SharedValue<number>) => {
  // Background image animation: fullscreen, just fades in/out
  const backgroundImageStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.3], [0, 1]),
  }))
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.5], [0, 0.5]),
  }))
  // The pill sits at full opacity under the sheet and is revealed the instant
  // the opaque sheet hides at the collapsed rest.
  const miniStyle = useAnimatedStyle(() => ({
    opacity: getMiniPlayerOpacity(progress.value),
  }))
  // Content fades in over the first third of the expand, so the growing sheet
  // reveals it almost immediately; collapse mirrors the ramp while the shrinking
  // clip hides it. The sheet itself stays opaque throughout.
  const fullStyle = useAnimatedStyle(() => ({
    opacity: getFullscreenContentOpacity(progress.value),
  }))

  return {
    backdropStyle,
    backgroundImageStyle,
    fullStyle,
    miniStyle,
  }
}
