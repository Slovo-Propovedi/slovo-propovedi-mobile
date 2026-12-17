import { useCtx } from '@reatom/npm-react'
import { useCallback, useEffect, useRef } from 'react'
import { type TVRemoteEvent } from 'react-native'
import { isDpadNavigationPlatform } from '../tv/isDpadNavigationPlatform'
import { requestNativeFocus } from '../tv/requestNativeFocus'
import { useTVKeyEvents } from '../tv/useTVKeyEvents'
import { type ListFocusModel } from './createListFocusModel'
import { useFocusTargetNode } from './focusTargetQueries'

const KEY_ACTION_UP = 1
const UP_EVENTS = new Set(['longUp', 'up'])

/**
 * D-pad Up route of the unentered fullscreen sheet container on Android. The
 * container's native `nextFocusUp` targets the registered `sheetMenu` (or
 * `sheetAction`) control, but when the container gained focus before the chrome
 * slots registered — or the native target was stale in that first frame — the
 * key-down focus search can escape to the player header (the tour/help button).
 * This key-up safety net resolves the live chrome slots and moves focus onto
 * `sheetMenu ?? SheetAction`, so Up never rests on the header escape. The
 * container's own native target still wins when it is already in place.
 * @param model - Focus model of the sheet list (entered/container-focus atoms).
 */
export const useSheetContainerUpFocus = (model: ListFocusModel) => {
  const ctx = useCtx()
  const sheetMenuNode = useFocusTargetNode('sheetMenu')
  const sheetActionNode = useFocusTargetNode('sheetAction')
  const targetsRef = useRef({ action: sheetActionNode, menu: sheetMenuNode })
  const wasContainerFocusedRef = useRef(false)

  useEffect(() => {
    targetsRef.current = { action: sheetActionNode, menu: sheetMenuNode }
  })

  useEffect(() => {
    const check = () => {
      if (ctx.get(model.enteredAtom)) wasContainerFocusedRef.current = false
      else if (ctx.get(model.containerFocusedAtom)) wasContainerFocusedRef.current = true
    }
    check()
    const unsubEntered = ctx.subscribe(model.enteredAtom, check)
    const unsubFocused = ctx.subscribe(model.containerFocusedAtom, check)
    return () => {
      unsubEntered()
      unsubFocused()
    }
  }, [ctx, model.containerFocusedAtom, model.enteredAtom])

  const handleTVEvent = useCallback(
    (event: TVRemoteEvent) => {
      if (!isDpadNavigationPlatform()) return
      if (Number(event.eventKeyAction) !== KEY_ACTION_UP) return
      if (!UP_EVENTS.has(event.eventType)) return
      if (ctx.get(model.enteredAtom)) return

      const containerFocused = ctx.get(model.containerFocusedAtom) || wasContainerFocusedRef.current
      if (!containerFocused) return

      const target = targetsRef.current.menu ?? targetsRef.current.action
      if (target === null) return

      wasContainerFocusedRef.current = false
      requestNativeFocus(target)
    },
    [ctx, model.containerFocusedAtom, model.enteredAtom],
  )

  useTVKeyEvents(handleTVEvent)
}
