import { useCallback, useEffect, useRef } from 'react'
import { type TVRemoteEvent } from 'react-native'
import { isDpadNavigationPlatform } from '../../lib/tv/isDpadNavigationPlatform'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'
import { useTVKeyEvents } from '../../lib/tv/useTVKeyEvents'
import { useTvModalFocusInputState, useTvModalFocusNode } from './tvModalFocusContext'

const KEY_ACTION_DOWN = 0
const KEY_ACTION_UP = 1
const DOWN_EVENTS = new Set(['down', 'longDown'])

/**
 * JS fallback for the modal's dismiss → input Down hop when native nextFocusDown
 * skips the input (Android touch-mode focus search skips a ReactEditText). The
 * dismiss control's focus arms it; a key already handled natively (input
 * focused) clears the marker without a duplicate request, while a skip requests
 * the input synchronously (zero delay) so the wrong landing never persists.
 * @returns Focus prop to spread onto the dismiss control.
 */
export const useTvModalDismissInputRoute = () => {
  const inputNode = useTvModalFocusNode('input')
  const inputFocusState = useTvModalFocusInputState()
  const inputNodeRef = useRef(inputNode)

  useEffect(() => {
    inputNodeRef.current = inputNode
  })

  const onFocus = useCallback(() => {
    if (inputFocusState !== null) inputFocusState.setDismissActive(true)
  }, [inputFocusState])

  const handleTVEvent = useCallback(
    (event: TVRemoteEvent) => {
      if (inputFocusState === null) return
      if (!isDpadNavigationPlatform()) return
      const action = Number(event.eventKeyAction)
      if (action !== KEY_ACTION_DOWN && action !== KEY_ACTION_UP) return
      if (!inputFocusState.isDismissActive()) return
      if (!DOWN_EVENTS.has(event.eventType)) {
        if (action === KEY_ACTION_UP) inputFocusState.setDismissActive(false)
        return
      }
      inputFocusState.setDismissActive(false)
      if (inputFocusState.isInputFocused()) return
      requestNativeFocus(inputNodeRef.current)
    },
    [inputFocusState],
  )

  useTVKeyEvents(handleTVEvent)

  return { onFocus }
}
