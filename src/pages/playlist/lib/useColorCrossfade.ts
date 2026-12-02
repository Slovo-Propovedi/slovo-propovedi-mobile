import { useLayoutEffect, useRef, useState } from 'react'
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'

/**
 * Background color crossfade length. One mechanism family for the whole screen:
 * the page fill blends the previous color into the resolved one, while the hero
 * gradient blends its previous stops into the new ones on the same clock.
 */
export const BACKGROUND_FADE_MS = 200

/**
 * Opacity style for the incoming color layer plus the color it must sit on.
 *
 * The layer starts settled at full opacity: a known artwork (persisted palette
 * cache) paints its final color on the first frame, with no dark pre-palette
 * flash and no fade-in. On a later change the previous color stays committed as
 * the base and the new layer fades in over it, so a mounted screen blends
 * color-to-color and never passes through the dark pending base. Only a freshly
 * mounted pending palette (base = the dark neutral) fades up from black.
 * @param backgroundColor - Resolved background color the fade reacts to.
 */
export const useColorCrossfade = (backgroundColor: string) => {
  const opacity = useSharedValue(1)
  const previousColor = useRef(backgroundColor)
  // `base` is the color painted under the incoming layer; `shown` tracks the
  // color the current frame settled on. The render-phase update is React's
  // "adjust state on prop change" pattern: the old color becomes the base in the
  // same render the new one arrives, without an extra effect or frame.
  const [colors, setColors] = useState(() => ({ base: backgroundColor, shown: backgroundColor }))

  if (colors.shown !== backgroundColor) setColors({ base: colors.shown, shown: backgroundColor })

  useLayoutEffect(() => {
    if (previousColor.current === backgroundColor) return

    previousColor.current = backgroundColor
    opacity.value = 0
    opacity.value = withTiming(1, { duration: BACKGROUND_FADE_MS })
  }, [backgroundColor, opacity])

  return {
    baseColor: colors.base,
    style: useAnimatedStyle(() => ({ opacity: opacity.value })),
  }
}
