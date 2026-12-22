import { Platform } from 'react-native'

const FINE_POINTER_QUERY = '(pointer: fine)'
const HOVER_QUERY = '(hover: hover)'

const matchesMedia = (query: string): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia(query).matches

const hasDesktopPointer = (): boolean =>
  matchesMedia(FINE_POINTER_QUERY) || matchesMedia(HOVER_QUERY)

/**
 * Whether the web browser is driven primarily by touch (phone/tablet). The
 * primary input decides, not touch capability: a desktop browser with a
 * touchscreen still reports a fine pointer and/or hover and stays non-touch,
 * so `navigator.maxTouchPoints` is deliberately ignored. A browser that
 * reports neither desktop signal counts as touch, so a mobile browser whose
 * pointer media queries are unavailable never gets desktop affordances.
 * Guarded so native runtimes (where a `matchMedia` polyfill may exist) and SSR
 * stay inert.
 * @returns True only on web without a fine pointer or hover.
 */
export const isTouchWebDevice = (): boolean => {
  if (Platform.OS !== 'web') return false
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false

  return !hasDesktopPointer()
}
