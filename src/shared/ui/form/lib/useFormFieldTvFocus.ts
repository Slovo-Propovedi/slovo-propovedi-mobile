import { type RefCallback, type RefObject, useCallback, useEffect, useRef } from 'react'
import { type TextInputInstance, type TVRemoteEvent } from 'react-native'
import { isDpadNavigationPlatform, useTVKeyEvents } from '../../../lib/tv'
import { requestNativeFocus } from '../../../lib/tv/requestNativeFocus'
import {
  useTvModalFocusInputState,
  useTvModalFocusNode,
  useTvModalFocusRole,
} from '../../tv-modal-focus/tvModalFocusContext'

const KEY_ACTION_UP = 1
const DOWN_EVENTS = new Set(['down', 'longDown'])
const UP_EVENTS = new Set(['longUp', 'up'])

/**
 * Registers the form input as the enclosing TV modal's input target (initial
 * autofocus) and wires its D-pad exit: Down leaves to the modal's primary
 * action, Up leaves to its dismiss control (when present). The input handles
 * caret movement itself otherwise; OK stays native so it opens the keyboard.
 * @param params - Focus state and the field's own ref.
 * @param params.inputRef - Ref of the TextInput host.
 * @param params.isFocused - Whether the input currently owns native focus.
 * @returns Callback ref to attach to the TextInput.
 */
export const useFormFieldTvFocus = ({
  inputRef,
  isFocused,
}: {
  inputRef: RefObject<null | TextInputInstance>
  isFocused: boolean
}): RefCallback<TextInputInstance> => {
  const setRoleRef = useTvModalFocusRole<TextInputInstance>('input', inputRef)
  const primaryNode = useTvModalFocusNode('primary')
  const dismissNode = useTvModalFocusNode('dismiss')
  const inputFocusState = useTvModalFocusInputState()
  const isActive = isDpadNavigationPlatform() && isFocused
  const isActiveRef = useRef(isActive)
  const targetsRef = useRef({ dismiss: dismissNode, primary: primaryNode })

  useEffect(() => {
    isActiveRef.current = isActive
    targetsRef.current = { dismiss: dismissNode, primary: primaryNode }
  })

  const handleTVEvent = useCallback(
    (event: TVRemoteEvent) => {
      const action = Number(event.eventKeyAction)
      // Focus arrived here from another control on this key's key-down: ignore
      // the key release that would otherwise bounce off the input.
      if (inputFocusState?.isKeyUpIgnored() === true) {
        if (action === KEY_ACTION_UP) inputFocusState.setKeyUpIgnored(false)
        return
      }
      if (!isActiveRef.current) return
      if (action !== KEY_ACTION_UP) return

      const { dismiss, primary } = targetsRef.current
      if (DOWN_EVENTS.has(event.eventType) && primary !== null) {
        requestNativeFocus(primary)
        return
      }
      if (UP_EVENTS.has(event.eventType) && dismiss !== null) requestNativeFocus(dismiss)
    },
    [inputFocusState],
  )

  useTVKeyEvents(handleTVEvent)

  return setRoleRef
}
