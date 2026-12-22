import { Platform } from 'react-native'

const COARSE_POINTER_QUERY = '(pointer: coarse)'

/**
 * Whether the app runs on a touch-capable web device. Coarse pointer covers
 * phones/tablets whose primary input is touch; `maxTouchPoints` catches touch
 * laptops and tablets that report a fine primary pointer. Guarded so native
 * runtimes (where a `matchMedia` polyfill may exist) and SSR stay inert.
 * @returns True only on web with a coarse pointer or touch points.
 */
export const isTouchWebDevice = (): boolean => {
  if (Platform.OS !== 'web') return false

  const matchesCoarsePointer =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(COARSE_POINTER_QUERY).matches
  const hasTouchPoints = typeof navigator !== 'undefined' && (navigator.maxTouchPoints ?? 0) > 0

  return matchesCoarsePointer || hasTouchPoints
}
