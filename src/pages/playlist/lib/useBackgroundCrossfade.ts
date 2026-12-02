import { useLayoutEffect } from 'react'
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
 * A color change resets the layer to opacity 0 in a LAYOUT effect, so the reset
 * lands in the same commit as the new color (before paint) and the fade starts
 * from 0. A passive effect would let the previous fade's opacity 1 paint the new
 * color for one frame — the in-place playlist switch blink.
 * @param backgroundColor - Resolved background color the fade reacts to.
 */
export const useBackgroundCrossfade = (backgroundColor: string) => {
  const opacity = useSharedValue(0)

  useLayoutEffect(() => {
    opacity.value = 0
    opacity.value = withTiming(1, { duration: BACKGROUND_FADE_MS })
  }, [backgroundColor, opacity])

  return useAnimatedStyle(() => ({ opacity: opacity.value }))
}

/**
 * Fade-out opacity style for the dark hero veil. A color change re-raises it to
 * opaque 1 in a LAYOUT effect (same commit as the new gradient), so the new
 * color never paints at full strength for a frame before the fade restarts. It
 * is the fade-out counterpart of the page crossfade.
 * @param backgroundColor - Resolved background color the fade reacts to.
 */
export const useBackgroundVeilFade = (backgroundColor: string) => {
  const opacity = useSharedValue(1)

  useLayoutEffect(() => {
    opacity.value = 1
    opacity.value = withTiming(0, { duration: BACKGROUND_FADE_MS })
  }, [backgroundColor, opacity])

  return useAnimatedStyle(() => ({ opacity: opacity.value }))
}
