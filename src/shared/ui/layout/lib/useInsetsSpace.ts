import { useLayoutEffect } from 'react'
import { type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated'

/**
 * Shared-value mirror of an inset-derived size, assigned before paint.
 *
 * Every delivery is written DIRECTLY, so the paddings it feeds snap: the
 * content lands on the new value in the commit that carries the inset, with no
 * tween.
 * @param inset - Inset-derived size in dp (chrome reserve).
 * @returns Shared value the animated style reads on the UI thread.
 */
const useInsetMirror = (inset: number): SharedValue<number> => {
  const mirror = useSharedValue(inset)

  useLayoutEffect(() => {
    mirror.value = inset
  }, [inset, mirror])

  return mirror
}

/**
 * Bottom chrome reserve for a trailing spacer that snaps on every change. It
 * only reserves scroll extent; the screen's safe-area edges are native.
 * @param space - Bottom chrome reserve in dp.
 */
export const useInsetsSpace = (space: number) => {
  const mirror = useInsetMirror(space)

  return useAnimatedStyle(() => ({ height: mirror.value }))
}
