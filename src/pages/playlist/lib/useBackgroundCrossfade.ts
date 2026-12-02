import { useEffect } from 'react'
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'

/**
 * Background crossfade length. One mechanism for the whole screen: the resolved
 * color fades in over the constant dark base (solid page layer and hero
 * gradient both read it), so pre-palette → artwork is a blend, never a pop.
 */
export const BACKGROUND_FADE_MS = 200

/**
 * Opacity style for a resolved background layer. The layer is mounted at
 * opacity 0 on the dark base and fades to 1; a new resolved color restarts the
 * fade, so the previous frame is the dark base again rather than a hard cut.
 * @param backgroundColor - Resolved background color the fade reacts to.
 */
export const useBackgroundCrossfade = (backgroundColor: string) => {
  const opacity = useSharedValue(0)

  useEffect(() => {
    opacity.value = 0
    opacity.value = withTiming(1, { duration: BACKGROUND_FADE_MS })
  }, [backgroundColor, opacity])

  return useAnimatedStyle(() => ({ opacity: opacity.value }))
}
