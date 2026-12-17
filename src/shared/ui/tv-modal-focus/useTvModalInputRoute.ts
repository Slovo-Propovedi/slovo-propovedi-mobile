import { useCallback, useEffect, useRef } from 'react'
import { type TVRemoteEvent } from 'react-native'
import { isDpadNavigationPlatform } from '../../lib/tv/isDpadNavigationPlatform'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'
import { useTVKeyEvents } from '../../lib/tv/useTVKeyEvents'
import {
  type TvModalInputRouteDirection,
  useTvModalFocusInputState,
  useTvModalFocusNode,
} from './tvModalFocusContext'

const KEY_ACTION_DOWN = 0
const KEY_ACTION_UP = 1
const ROUTE_EVENTS: Record<TvModalInputRouteDirection, Set<string>> = {
  down: new Set(['down', 'longDown']),
  up: new Set(['longUp', 'up']),
}

/**
 * JS fallback for a control's D-pad route onto the modal input when native
 * nextFocus* skips it (Android touch-mode focus search skips a ReactEditText).
 * The origin control's focus arms its direction; a key already handled
 * natively (input focused) clears the markers without a duplicate request,
 * while a skip requests the input synchronously (zero delay) so the wrong
 * landing never persists.
 * @param direction - D-pad direction from the origin control to the input.
 * @returns Focus prop to spread onto the origin control.
 */
export const useTvModalInputRoute = (direction: TvModalInputRouteDirection) => {
  const inputNode = useTvModalFocusNode('input')
  const inputFocusState = useTvModalFocusInputState()
  const inputNodeRef = useRef(inputNode)

  useEffect(() => {
    inputNodeRef.current = inputNode
  })

  const onFocus = useCallback(() => {
    if (inputFocusState !== null) inputFocusState.setInputRouteActive(direction, true)
  }, [direction, inputFocusState])

  const handleTVEvent = useCallback(
    (event: TVRemoteEvent) => {
      if (inputFocusState === null) return
      if (!isDpadNavigationPlatform()) return
      const action = Number(event.eventKeyAction)
      if (action !== KEY_ACTION_DOWN && action !== KEY_ACTION_UP) return
      if (!inputFocusState.isInputRouteActive(direction)) return
      if (!ROUTE_EVENTS[direction].has(event.eventType)) {
        if (action === KEY_ACTION_UP) inputFocusState.setInputRouteActive(direction, false)
        return
      }
      if (action === KEY_ACTION_DOWN) {
        // The gesture's release key-up is still to come: keep the route armed so
        // the input's focus marks that release as landing (no bounce off the input).
        if (inputFocusState.isInputFocused()) {
          inputFocusState.clearInputRoutes()
          return
        }
        requestNativeFocus(inputNodeRef.current)
        return
      }
      inputFocusState.clearInputRoutes()
      if (inputFocusState.isInputFocused()) return
      requestNativeFocus(inputNodeRef.current)
    },
    [direction, inputFocusState],
  )

  useTVKeyEvents(handleTVEvent)

  return { onFocus }
}
