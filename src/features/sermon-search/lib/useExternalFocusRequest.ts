import { useEffect, useRef } from 'react'
import { type TextInputInstance } from 'react-native'

interface FieldRef {
  current: null | TextInputInstance
}

/**
 * Focuses the field once per external focus request. The nonce seeds the last
 * handled value so a stale request is not replayed when the bar remounts, and a
 * redundant bump on an already-focused field stays a no-op.
 *
 * A programmatic focus does not pass through the field's own focus handler on
 * every platform, so the applied request reports itself through `onApplied`:
 * the owner's focus state (and the page's cancel circle) must follow the caret.
 * @param focusRequest - Monotonic request counter from `searchFocusRequestAtom`.
 * @param fieldRef - Ref to the field the request targets.
 * @param isEnabled - Whether this field may take focus; a disabled field still consumes the request.
 * @param onApplied - Called after a request actually focused the field.
 */
export const useExternalFocusRequest = (
  focusRequest: number,
  fieldRef: FieldRef,
  isEnabled: boolean,
  onApplied?: (isFocused: boolean) => void,
) => {
  const lastHandledRef = useRef(focusRequest)

  useEffect(() => {
    if (focusRequest === lastHandledRef.current) return

    lastHandledRef.current = focusRequest

    if (!isEnabled) return

    const field = fieldRef.current
    if (!field) return

    field.focus()
    onApplied?.(true)
  }, [focusRequest, fieldRef, isEnabled, onApplied])
}
