import { useSyncExternalStore } from 'react'
import { Platform } from 'react-native'

const FINE_POINTER_QUERY = '(pointer: fine)'
const HOVER_QUERY = '(hover: hover)'
const POINTER_QUERIES = [FINE_POINTER_QUERY, HOVER_QUERY] as const

const hasMediaQueryList = (): boolean =>
  Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.matchMedia === 'function'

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

const subscribeToMediaQuery = (query: string, onChange: () => void): (() => void) => {
  const mediaQueryList = window.matchMedia(query)

  if (typeof mediaQueryList.addEventListener === 'function') {
    mediaQueryList.addEventListener('change', onChange)
    return () => mediaQueryList.removeEventListener('change', onChange)
  }

  // Older Safari / WebViews only expose the deprecated listener pair.
  if (typeof mediaQueryList.addListener === 'function') {
    mediaQueryList.addListener(onChange)
    return () => mediaQueryList.removeListener(onChange)
  }

  return () => {}
}

const subscribeTouchWebDevice = (onChange: () => void): (() => void) => {
  if (!hasMediaQueryList()) return () => {}

  const unsubscribes = POINTER_QUERIES.map(query => subscribeToMediaQuery(query, onChange))

  return () => unsubscribes.forEach(unsubscribe => unsubscribe())
}

/**
 * Reactive variant of `isTouchWebDevice` for React components: subscribes to
 * both primary-input media queries, so platform-gated UI flips live in both
 * directions (desktop browser ↔ mobile emulation) without a reload.
 * @returns Whether the current browser is touch-primary.
 */
export const useTouchWebDevice = (): boolean =>
  useSyncExternalStore(subscribeTouchWebDevice, isTouchWebDevice, isTouchWebDevice)
