import { useCallback, useEffect, useRef } from 'react'
import { type TVRemoteEvent } from 'react-native'
import { isDpadNavigationPlatform } from './isDpadNavigationPlatform'
import { useTVKeyEvents } from './useTVKeyEvents'

// Android TV remotes deliver the MENU button through the native HW key helper,
// which maps KEYCODE_MENU to the `menu` TV event on both down and up. The key-up
// is the completed press (the same encoding the fullscreen seek hook reads).
const KEY_ACTION_UP = 1

// Enabled MENU-key consumers form a priority hierarchy: a focused sermon row
// (default priority) wins over a page-level fallback (negative priority), so
// one key press never opens two menus at once.
interface MenuKeyClaim {
  priority: number
}

const menuKeyClaims = new Map<symbol, MenuKeyClaim>()

const selectTopMenuKeyClaim = (): null | symbol => {
  let topId: null | symbol = null
  let topPriority = -Infinity
  for (const [id, claim] of menuKeyClaims) {
    if (claim.priority <= topPriority) continue
    topId = id
    topPriority = claim.priority
  }
  return topId
}

interface TVMenuKeyOptions {
  /** Higher wins when several consumers are enabled; defaults to 0. */
  priority?: number
}

/**
 * Opens something on the remote MENU key while it is enabled. Inert off the
 * D-pad platforms and on web, which has no TV emitter. When multiple enabled
 * consumers compete, only the highest-priority one runs.
 * @param enabled - Whether this consumer currently owns the MENU key.
 * @param onPress - Runs once on the MENU key release while enabled.
 * @param options - Optional priority in the MENU-key hierarchy.
 */
export const useTVMenuKey = (enabled: boolean, onPress: () => void, options?: TVMenuKeyOptions) => {
  const priority = options?.priority ?? 0
  const claimIdRef = useRef(Symbol('tvMenuKey'))
  const isActiveRef = useRef(isDpadNavigationPlatform() && enabled)
  const onPressRef = useRef(onPress)

  useEffect(() => {
    isActiveRef.current = isDpadNavigationPlatform() && enabled
    onPressRef.current = onPress
  })

  useEffect(() => {
    if (!isDpadNavigationPlatform() || !enabled) return
    const claimId = claimIdRef.current
    menuKeyClaims.set(claimId, { priority })
    return () => {
      menuKeyClaims.delete(claimId)
    }
  }, [enabled, priority])

  const handleTVEvent = useCallback((event: TVRemoteEvent) => {
    if (!isActiveRef.current) return
    if (event.eventType !== 'menu') return
    if (Number(event.eventKeyAction) !== KEY_ACTION_UP) return
    if (selectTopMenuKeyClaim() !== claimIdRef.current) return

    onPressRef.current()
  }, [])

  useTVKeyEvents(handleTVEvent)
}
