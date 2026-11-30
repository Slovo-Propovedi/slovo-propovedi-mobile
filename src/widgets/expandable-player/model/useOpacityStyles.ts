import { interpolate, type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { getMiniPlayerOpacity } from '../lib/getContainerOpacity'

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
  // Content fades out as the collapse passes 0.8 → 0.5 and is fully back once
  // the sheet shows it again on expand; the sheet itself stays opaque throughout.
  const fullStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.5, 0.8], [0, 1]),
  }))

  return {
    backdropStyle,
    backgroundImageStyle,
    fullStyle,
    miniStyle,
  }
}
