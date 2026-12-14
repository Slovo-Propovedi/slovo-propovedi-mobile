import { useCallback, useEffect, useRef } from 'react'
import { type TVRemoteEvent } from 'react-native'
import { isDpadNavigationPlatform } from './isDpadNavigationPlatform'
import { useTVKeyEvents } from './useTVKeyEvents'

// Android TV remotes deliver the MENU button through the native HW key helper,
// which maps KEYCODE_MENU to the `menu` TV event on both down and up. The key-up
// is the completed press (the same encoding the fullscreen seek hook reads).
const KEY_ACTION_UP = 1

/**
 * Opens something on the remote MENU key while it is enabled. Inert off the
 * D-pad platforms and on web, which has no TV emitter.
 * @param enabled - Whether this consumer currently owns the MENU key.
 * @param onPress - Runs once on the MENU key release while enabled.
 */
export const useTVMenuKey = (enabled: boolean, onPress: () => void) => {
  const isActiveRef = useRef(isDpadNavigationPlatform() && enabled)
  const onPressRef = useRef(onPress)

  useEffect(() => {
    isActiveRef.current = isDpadNavigationPlatform() && enabled
    onPressRef.current = onPress
  })

  const handleTVEvent = useCallback((event: TVRemoteEvent) => {
    if (!isActiveRef.current) return
    if (event.eventType !== 'menu') return
    if (Number(event.eventKeyAction) !== KEY_ACTION_UP) return

    onPressRef.current()
  }, [])

  useTVKeyEvents(handleTVEvent)
}
