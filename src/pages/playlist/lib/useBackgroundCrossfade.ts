import { useEffect } from 'react'
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'

/**
 * Background crossfade length. One mechanism family for the whole screen: the
 * page background fades the resolved color in over the constant dark base,
 * while the hero gradient lifts a dark veil off the resolved color. Both read
 * the same clock, so pre-palette → artwork is a blend, never a pop.
 */
export const BACKGROUND_FADE_MS = 200

/**
 * Fade-in opacity style for a resolved background layer over the dark base.
 * The layer is mounted at opacity 0 on the dark base and fades to 1; a new
 * resolved color restarts the fade, so the previous frame is the dark base
 * again rather than a hard cut.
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

/**
 * Fade-out opacity style for the dark hero veil. The veil is mounted opaque
 * over the resolved gradient and fades to 0; a new resolved color re-raises it,
 * so the gradient always crossfades from the pending dark look into the
 * artwork→palette blend. It is the fade-out counterpart of the page crossfade.
 * @param backgroundColor - Resolved background color the fade reacts to.
 */
export const useBackgroundVeilFade = (backgroundColor: string) => {
  const opacity = useSharedValue(1)

  useEffect(() => {
    opacity.value = 1
    opacity.value = withTiming(0, { duration: BACKGROUND_FADE_MS })
  }, [backgroundColor, opacity])

  return useAnimatedStyle(() => ({ opacity: opacity.value }))
}
