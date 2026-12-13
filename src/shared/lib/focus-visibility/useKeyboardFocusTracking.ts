import { useEffect } from 'react'
import { Platform } from 'react-native'
import { ensureKeyboardFocusTracking, releaseKeyboardFocusTracking } from './keyboardFocusTracker'

/**
 * Installs the app-wide keyboard/pointer modality listeners (web only).
 *
 * Mount once, above the content: the modality is global state, so the tracker
 * reference-counts consumers and keeps exactly one listener set alive.
 */
export const useKeyboardFocusTracking = (): void => {
  useEffect(() => {
    if (Platform.OS !== 'web') return

    ensureKeyboardFocusTracking()

    return releaseKeyboardFocusTracking
  }, [])
}
