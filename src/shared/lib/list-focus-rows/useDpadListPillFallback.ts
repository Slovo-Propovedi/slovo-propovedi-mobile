import { useCallback, useEffect, useRef } from 'react'
import { useFocusTargetNode } from '../list-navigation'
import { requestNativeFocus, useTVKeyEvents } from '../tv'

const KEY_ACTION_UP = 1
const DOWN_EVENTS = new Set(['down', 'longDown'])

/**
 * Safety net for the unentered list container's Down route to the mini pill.
 *
 * The native `nextFocusDown` is the primary route (instant, no JS). When the
 * native engine keeps focus on the container instead (e.g. The pill slot was
 * momentarily invalid), the release of that Down arrives while the container
 * is still focused and unentered: request the pill node directly, mirroring
 * the sheet chain's `useSheetChromeDownFocus` guard.
 * @param params - Gate state and whether this list uses the page chain.
 * @param params.enabled - Opt in only for page lists without the sheet chain.
 * @param params.isEntered - Whether the list is entered (Down traps inside).
 * @param params.isContainerFocused - Whether the unentered wrapper holds focus.
 */
export const useDpadListPillFallback = ({
  enabled,
  isContainerFocused,
  isEntered,
}: {
  enabled: boolean
  isContainerFocused: boolean
  isEntered: boolean
}) => {
  const miniPillNode = useFocusTargetNode('miniPill')
  const stateRef = useRef({ isContainerFocused, isEntered, miniPillNode })
  useEffect(() => {
    stateRef.current = { isContainerFocused, isEntered, miniPillNode }
  })

  useTVKeyEvents(
    useCallback(
      event => {
        if (!enabled) return
        if (Number(event.eventKeyAction) !== KEY_ACTION_UP) return
        if (!DOWN_EVENTS.has(event.eventType)) return
        const state = stateRef.current
        if (state.isEntered || !state.isContainerFocused) return
        if (state.miniPillNode === null) return
        requestNativeFocus(state.miniPillNode)
      },
      [enabled],
    ),
  )
}
