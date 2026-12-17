import { type ReactNode, type RefObject, useCallback, useRef, useState } from 'react'
import { type TextInputInstance, type TVRemoteEvent, View, type ViewInstance } from 'react-native'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'
import { useTVKeyEvents } from '../../lib/tv/useTVKeyEvents'
import { FocusRing } from '../focus-ring/FocusRing'
import { getFocusRingRadius } from '../focus-ring/focusRing.lib'
import {
  useTvModalFocusInputState,
  useTvModalFocusRole,
  useTvModalFocusTag,
} from '../tv-modal-focus/tvModalFocusContext'
import { formStyles } from './formStyles'

const KEY_ACTION_UP = 1
const SELECT_EVENTS = new Set(['longSelect', 'select'])

/**
 * TV modal focus target that wraps a form input. Native focus search cannot
 * land on the text field itself (the Android focus engine skips ReactEditText),
 * so sibling controls point their `nextFocus*` here instead: a plain focusable
 * View with the modal focus ring. Focus arriving on the host immediately moves
 * to the text field programmatically (`input.focus()`), keeping typing/IME and
 * OK editing semantics identical to the focused field, and ignores the landing
 * key's release so the field's own Up/Down route cannot bounce to a sibling.
 * OK pressed while the host still holds focus also enters the field; it never
 * triggers the primary action — that stays on the primary button.
 * @param root0 - Host props.
 * @param root0.children - The wrapped form input.
 * @param root0.inputRef - Ref of the wrapped TextInput.
 */
export const FormFieldInputHost = ({
  children,
  inputRef,
}: {
  children: ReactNode
  inputRef: RefObject<null | TextInputInstance>
}) => {
  const setHostRef = useTvModalFocusRole<ViewInstance>('inputHost')
  const primaryTag = useTvModalFocusTag('primary')
  const dismissTag = useTvModalFocusTag('dismiss')
  const inputFocusState = useTvModalFocusInputState()
  const [isFocused, setIsFocused] = useState(false)
  const isFocusedRef = useRef(false)

  const handleTVEvent = useCallback(
    (event: TVRemoteEvent) => {
      if (!isFocusedRef.current) return
      if (Number(event.eventKeyAction) !== KEY_ACTION_UP) return
      if (!SELECT_EVENTS.has(event.eventType)) return
      requestNativeFocus(inputRef.current)
    },
    [inputRef],
  )

  useTVKeyEvents(handleTVEvent)

  return (
    <View
      focusable
      ref={setHostRef}
      accessible={false}
      nextFocusUp={dismissTag}
      nextFocusDown={primaryTag}
      onBlur={() => {
        isFocusedRef.current = false
        setIsFocused(false)
      }}
      onFocus={() => {
        isFocusedRef.current = true
        setIsFocused(true)
        inputFocusState?.setKeyUpIgnored(true)
        requestNativeFocus(inputRef.current)
      }}
    >
      {children}
      {isFocused ? <FocusRing radius={getFocusRingRadius(formStyles.input)} /> : null}
    </View>
  )
}
