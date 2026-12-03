import { useEffect } from 'react'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'

/**
 * Mirrors a render-time boolean into a shared value that worklets can read,
 * keeping the mirror in sync whenever the React value flips.
 * @param value - The current render-time boolean.
 * @returns The shared-value mirror.
 */
export const useBooleanMirror = (value: boolean): SharedValue<boolean> => {
  const mirror = useSharedValue(value)

  useEffect(() => {
    mirror.value = value
  }, [mirror, value])

  return mirror
}
