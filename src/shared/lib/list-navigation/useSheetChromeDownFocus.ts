import { useCallback, useEffect, useRef } from 'react'
import { type TVRemoteEvent } from 'react-native'
import { isDpadNavigationPlatform } from '../tv/isDpadNavigationPlatform'
import { requestNativeFocus } from '../tv/requestNativeFocus'
import { useTVKeyEvents } from '../tv/useTVKeyEvents'
import { useFocusTargetNode } from './focusTargetQueries'

const DOWN_EVENTS = new Set(['down', 'longDown'])

interface SheetChromeFocusHandlers {
  onBlur: () => void
  onFocus: () => void
}

/**
 * D-pad Down route of the fullscreen sheet chrome (playlist menu, current-sermon
 * buttons). The chrome lives inside the list's scroll subtree, where the native
 * focus search can be narrowed away from the container; the remote hardware
 * event therefore requests native focus on the container registered in the
 * `sheetList` slot — the same node the progress bar's Up route targets. Focus
 * tracking per control key keeps the route active only while that control owns
 * focus, and the list's own scroll gate (`useListScrollEnabled`) keeps the
 * scroll view from taking focus or scrolling on the same key press.
 * @returns Stable focus-handler factory keyed by control identity.
 */
export const useSheetChromeDownFocus = () => {
  const sheetListNode = useFocusTargetNode('sheetList')
  const sheetListNodeRef = useRef(sheetListNode)
  const focusedKeysRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    sheetListNodeRef.current = sheetListNode
  })

  const focusHandlersFor = useCallback(
    (key: string): SheetChromeFocusHandlers => ({
      onBlur: () => {
        focusedKeysRef.current.delete(key)
      },
      onFocus: () => {
        focusedKeysRef.current.add(key)
      },
    }),
    [],
  )

  const handleTVEvent = useCallback((event: TVRemoteEvent) => {
    if (!isDpadNavigationPlatform()) return
    if (focusedKeysRef.current.size === 0) return
    if (!DOWN_EVENTS.has(event.eventType)) return

    requestNativeFocus(sheetListNodeRef.current)
  }, [])

  useTVKeyEvents(handleTVEvent)

  return { focusHandlersFor }
}
