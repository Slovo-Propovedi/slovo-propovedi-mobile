import { useLayoutEffect, useSyncExternalStore } from 'react'
import { useWindowDimensions } from 'react-native'
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  type EdgeInsets,
  getInsetsForOrientation,
  recordInsets,
  subscribeToInsetsCache,
} from './insetsCache'

/**
 * Safe-area insets of the current orientation, applied from the
 * per-orientation cache instead of the live delivery.
 *
 * The cache is the authority for the first commit: it seeds the boot
 * orientation synchronously from the native window snapshot (reload and cold
 * start) and keeps every visited orientation's settled values across sessions.
 * A rotation therefore paints the cached padding on its first commit — not the
 * previous orientation's values and not the transient bars-hidden zero wave —
 * and the restored live delivery replaces the cached copy afterwards.
 *
 * A delivery is recorded under the orientation of its OWN frame
 * (`useSafeAreaFrame`), not of the window dimensions: the library updates both
 * from one native event, while `useWindowDimensions` flips first. A delivery
 * that still carries the previous orientation's insets then lands in its own
 * (old) slot, where its value is already correct, instead of poisoning the
 * new orientation's entry with stale padding. Only the APPLIED value is keyed
 * by the window orientation.
 *
 * An orientation never visited (and not hydrated yet) falls back to the live
 * delivery, so the very first entry into it behaves like before: the platform
 * shows the system bars again and the content settles once.
 */
export const useOrientationInsets = (): EdgeInsets => {
  const { height, width } = useWindowDimensions()
  const frame = useSafeAreaFrame()
  const liveInsets = useSafeAreaInsets()
  const cachedInsets = useSyncExternalStore(subscribeToInsetsCache, () =>
    getInsetsForOrientation(width, height),
  )

  useLayoutEffect(() => {
    recordInsets(liveInsets, frame.width, frame.height)
  }, [frame.height, frame.width, liveInsets])

  return cachedInsets ?? liveInsets
}
