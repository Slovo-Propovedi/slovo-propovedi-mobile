import { useSyncExternalStore } from 'react'
import { Platform } from 'react-native'
import { getLatestWindowFrame, type WindowFrame } from './insetsCacheFrame'
import { subscribeToInsetsCache } from './insetsCacheListeners'

/**
 * Window size measured by the Android inset-sync bridge, or `null` where that
 * bridge is absent (iOS/web) or has not delivered yet.
 *
 * The native view reads its frame synchronously at the `WindowInsets` dispatch
 * and sends it over the fast device-event channel (~10 ms), so this is the
 * earliest truthful size after a rotation: `useWindowDimensions` can lag the
 * native relayout by a second or more under load, and a layout derived from the
 * stale size overshoots the new viewport (e.g. The playlist hero cover growing
 * past the landscape screen and hiding all content). Consumers treat a frame of
 * the OPPOSITE orientation as fresher than the lagging dimensions.
 */
export const useNativeWindowFrame = (): null | WindowFrame => {
  const frame = useSyncExternalStore(subscribeToInsetsCache, getLatestWindowFrame)

  // The device event only exists on Android; elsewhere the boot frame would be
  // stale forever, so the live window dimensions must stay authoritative.
  return Platform.OS === 'android' ? frame : null
}
