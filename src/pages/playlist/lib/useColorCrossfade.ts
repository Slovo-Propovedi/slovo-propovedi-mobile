import { useLayoutEffect, useRef, useState } from 'react'
import { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated'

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
 *
 * The reset and the fade are ONE sequenced assignment. Both writes are
 * delivered to the UI thread asynchronously, so a separate reset could in
 * theory outlive or cancel the fade and leave the incoming layer stuck at zero
 * opacity — the base, and on a cold open the pending black, would paint
 * forever (the gradient stayed black until the screen reopened). A zero-length
 * first step puts the reset and the fade in a single animation, so the layer
 * either fades in from its start value or keeps the settled opacity 1; it can
 * never settle at 0.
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
    opacity.value = withSequence(
      withTiming(0, { duration: 0 }),
      withTiming(1, { duration: BACKGROUND_FADE_MS }),
    )
  }, [backgroundColor, opacity])

  return { baseColor: colors.base, style: useAnimatedStyle(() => ({ opacity: opacity.value })) }
}

/**
 * Gradient crossfade: the previous color pair stays committed as the base layer
 * while the incoming pair fades in on the same clock as the page fill. Both
 * colors travel together because they come from one palette; a change in either
 * restarts the fade. The base pair is returned in `[primary, bottom]` order;
 * only `primary` feeds the hero stops, while `bottom` keeps the pair keyed to
 * the page fill on the same crossfade clock.
 * @param primaryColor - Resolved solid primary color.
 * @param bottomColor - Resolved page bottom color.
 */
export const useGradientCrossfade = (primaryColor: string, bottomColor: string) => {
  const opacity = useSharedValue(1)
  const previous = useRef({ bottomColor, primaryColor })
  const [colors, setColors] = useState(() => ({
    base: { bottomColor, primaryColor },
    shown: { bottomColor, primaryColor },
  }))

  if (colors.shown.primaryColor !== primaryColor || colors.shown.bottomColor !== bottomColor)
    setColors({ base: colors.shown, shown: { bottomColor, primaryColor } })

  useLayoutEffect(() => {
    const last = previous.current
    if (last.primaryColor === primaryColor && last.bottomColor === bottomColor) return

    previous.current = { bottomColor, primaryColor }
    opacity.value = withSequence(
      withTiming(0, { duration: 0 }),
      withTiming(1, { duration: BACKGROUND_FADE_MS }),
    )
  }, [bottomColor, primaryColor, opacity])

  return {
    baseColors: [colors.base.primaryColor, colors.base.bottomColor] as const,
    style: useAnimatedStyle(() => ({ opacity: opacity.value })),
  }
}
