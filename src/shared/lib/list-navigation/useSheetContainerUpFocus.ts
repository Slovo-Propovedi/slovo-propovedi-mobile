import { useCtx } from '@reatom/npm-react'
import { useCallback, useEffect, useRef } from 'react'
import { type TVRemoteEvent } from 'react-native'
import { isDpadNavigationPlatform } from '../tv/isDpadNavigationPlatform'
import { requestNativeFocus } from '../tv/requestNativeFocus'
import { useTVKeyEvents } from '../tv/useTVKeyEvents'
import { type ListFocusModel } from './createListFocusModel'
import { focusTargetStacksAtom } from './focusTargets'

const KEY_ACTION_DOWN = 0
const KEY_ACTION_UP = 1
const UP_EVENTS = new Set(['longUp', 'up'])

/**
 * D-pad Up route of the unentered fullscreen sheet container on Android. The
 * container's native `nextFocusUp` targets the registered `sheetMenu` (or
 * `sheetAction`) control, but when the container gained focus before the chrome
 * slots registered — or the native target was stale in that first frame — the
 * key-down focus search can escape to the player header (the tour/help button).
 * This key-up safety net resolves the live chrome slots and moves focus onto
 * `sheetMenu ?? SheetAction`, so Up never rests on the header escape. When the
 * native route was already registered at the focus claim it leaves the native
 * route alone (no duplicate request). The container's own native target still
 * wins when it is already in place.
 * @param model - Focus model of the sheet list (entered/container-focus atoms).
 */
export const useSheetContainerUpFocus = (model: ListFocusModel) => {
  const ctx = useCtx()
  const wasContainerFocusedRef = useRef(false)
  const nativeRouteMissingAtFocusRef = useRef(false)

  const readTarget = useCallback(() => {
    const stacks = ctx.get(focusTargetStacksAtom)
    return stacks.sheetMenu.at(-1)?.node ?? stacks.sheetAction.at(-1)?.node ?? null
  }, [ctx])

  useEffect(() => {
    const check = () => {
      if (ctx.get(model.enteredAtom)) {
        wasContainerFocusedRef.current = false
        nativeRouteMissingAtFocusRef.current = false
        return
      }
      if (ctx.get(model.containerFocusedAtom)) {
        wasContainerFocusedRef.current = true
        nativeRouteMissingAtFocusRef.current = readTarget() === null
      }
    }
    check()
    const unsubEntered = ctx.subscribe(model.enteredAtom, check)
    const unsubFocused = ctx.subscribe(model.containerFocusedAtom, check)
    return () => {
      unsubEntered()
      unsubFocused()
    }
  }, [ctx, model.containerFocusedAtom, model.enteredAtom, readTarget])

  const handleTVEvent = useCallback(
    (event: TVRemoteEvent) => {
      if (!isDpadNavigationPlatform()) return
      const action = Number(event.eventKeyAction)
      if (action !== KEY_ACTION_DOWN && action !== KEY_ACTION_UP) return
      if (!UP_EVENTS.has(event.eventType)) return
      if (ctx.get(model.enteredAtom)) return

      const containerFocused = ctx.get(model.containerFocusedAtom) || wasContainerFocusedRef.current
      if (!containerFocused) return
      // Native nextFocusUp already routed to the registered chrome; only correct
      // when the route was missing when the container took focus.
      if (!nativeRouteMissingAtFocusRef.current) return

      const target = readTarget()
      if (target === null) return

      wasContainerFocusedRef.current = false
      nativeRouteMissingAtFocusRef.current = false
      requestNativeFocus(target)
    },
    [ctx, model.containerFocusedAtom, model.enteredAtom, readTarget],
  )

  useTVKeyEvents(handleTVEvent)
}
