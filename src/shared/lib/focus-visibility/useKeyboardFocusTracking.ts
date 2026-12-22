import { useCallback, useEffect } from 'react'
import { Platform } from 'react-native'
import { ctx } from '../reatom-ctx'
import { useTVKeyEvents } from '../tv/useTVKeyEvents'
import { isHardwareNavigationEvent } from './focusModality'
import { armKeyboardFocus } from './isKeyboardFocus'
import { ensureKeyboardFocusTracking, releaseKeyboardFocusTracking } from './keyboardFocusTracker'

/**
 * Installs the app-wide keyboard/pointer modality listeners.
 *
 * Web: window keydown arms (any navigation key on desktop; Tab only on a
 * touch device), pointerdown disarms. Android
 * (phones, tablets, TV): the app-wide hardware key emitter (`onHWKeyEvent`)
 * arms on hardware navigation keys, because the native focus engine does not
 * tell JS what caused a focus. TV stays always armed through
 * `useIsKeyboardFocus`. Mount once, above the content.
 */
export const useKeyboardFocusTracking = (): void => {
  const handleHardwareKey = useCallback((event: unknown) => {
    if (Platform.OS !== 'android') return
    if (!isHardwareNavigationEvent(event)) return
    armKeyboardFocus(ctx, 'dpad')
  }, [])

  useTVKeyEvents(handleHardwareKey)

  useEffect(() => {
    if (Platform.OS !== 'web') return

    ensureKeyboardFocusTracking()

    return releaseKeyboardFocusTracking
  }, [])
}
