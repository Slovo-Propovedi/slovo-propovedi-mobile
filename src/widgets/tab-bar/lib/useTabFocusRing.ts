import { usePathname } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { Platform } from 'react-native'
import {
  initBarFocusActivity,
  isBarFocusActivityStale,
  markBarFocusActivity,
} from './barFocusActivity'

interface TabFocusRingState {
  isFocused: boolean
  onBlur: () => void
  onFocus: () => void
}

/**
 * Tracks whether a tab slot holds keyboard focus, for the slot's overlay ring.
 *
 * When a nested route pushes the focused screen away, the Android focus engine
 * re-homes the lost focus onto the first still-attached focusable view — a tab
 * — and the fork delivers that arrival to JS as an ordinary focus event with no
 * cause attached. The bar separates such restorations from real key focus by
 * route activity: a focus that follows a route change without an intermediate
 * focus event anywhere in the bar is a restoration, so it mounts no ring; the
 * arrival itself re-baselines the tracker, so the next arrival — a real key
 * press — rings again. IOS keeps the system's focus visuals and web keeps the
 * UA outline, so neither mounts this ring.
 */
export const useTabFocusRing = (): TabFocusRingState => {
  const pathname = usePathname()
  const [isFocused, setIsFocused] = useState(false)
  const [initialPathname] = useState(pathname)

  useEffect(() => {
    initBarFocusActivity(initialPathname)
  }, [initialPathname])

  const onFocus = useCallback(() => {
    // The route-activity heuristic exists for the Android focus engine, which
    // re-homes a removed screen's focus onto a tab with no key press. On web
    // focus only arrives from a real key press or pointer, so the first
    // keyboard entry after navigation must ring like any other entry.
    if (Platform.OS === 'web' || !isBarFocusActivityStale(pathname)) setIsFocused(true)
    markBarFocusActivity(pathname)
  }, [pathname])
  const onBlur = useCallback(() => setIsFocused(false), [])

  return { isFocused: Platform.OS !== 'ios' && isFocused, onBlur, onFocus }
}
