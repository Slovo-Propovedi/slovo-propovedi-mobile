import { useLayoutEffect, useRef } from 'react'
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'

/**
 * Background crossfade length. One mechanism family for the whole screen: the
 * page background fades the resolved color in over the constant dark base,
 * while the hero gradient lifts a dark veil off the resolved color. Both read
 * the same clock, so a later color change is a blend, never a pop.
 */
export const BACKGROUND_FADE_MS = 200

/**
 * Fade-in opacity style for a resolved background layer over the dark base.
 *
 * The layer starts settled at full opacity: a known artwork (persisted palette
 * cache) paints its final color on the first frame, with no dark pre-palette
 * flash and no fade-in. Only later color changes reset the layer to opacity 0
 * in a LAYOUT effect — same commit as the new color, before paint — so the new
 * color never paints for a frame at the previous fade's opacity.
 * @param backgroundColor - Resolved background color the fade reacts to.
 */
export const useBackgroundCrossfade = (backgroundColor: string) => {
  const opacity = useSharedValue(1)
  const hasMounted = useRef(false)

  useLayoutEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true
      return
    }

    opacity.value = 0
    opacity.value = withTiming(1, { duration: BACKGROUND_FADE_MS })
  }, [backgroundColor, opacity])

  return useAnimatedStyle(() => ({ opacity: opacity.value }))
}

/**
 * Fade-out opacity style for the dark hero veil. The veil starts hidden, so a
 * cache-hit palette paints its final gradient immediately. A later color change
 * re-raises it to opaque 1 in a LAYOUT effect (same commit as the new gradient),
 * so the new color never paints at full strength for a frame before the fade
 * restarts. It is the fade-out counterpart of the page crossfade.
 * @param backgroundColor - Resolved background color the fade reacts to.
 */
export const useBackgroundVeilFade = (backgroundColor: string) => {
  const opacity = useSharedValue(0)
  const hasMounted = useRef(false)

  useLayoutEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true
      return
    }

    opacity.value = 1
    opacity.value = withTiming(0, { duration: BACKGROUND_FADE_MS })
  }, [backgroundColor, opacity])

  return useAnimatedStyle(() => ({ opacity: opacity.value }))
}
