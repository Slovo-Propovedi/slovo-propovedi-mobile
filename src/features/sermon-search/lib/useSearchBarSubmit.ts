import { type RefObject, useCallback } from 'react'
import { type TextInputInstance } from 'react-native'
import { isDpadNavigationPlatform, requestNativeFocus } from 'shared/lib/tv'

/**
 * Wraps the field's submit handler: the hardware search key must leave focus
 * on the field (or let the page chain move it deliberately) — without this the
 * native focus search lands on the adjacent scope pill after the keyboard hides.
 * @param params - Input ref and owner submit handler.
 * @param params.inputRef - Ref of the search input.
 * @param params.onSubmit - Owner submit callback.
 * @returns Submit handler for the input.
 */
export const useSearchBarSubmit = ({
  inputRef,
  onSubmit,
}: {
  inputRef: RefObject<null | TextInputInstance>
  onSubmit?: () => void
}) =>
  useCallback(() => {
    onSubmit?.()
    if (isDpadNavigationPlatform()) requestNativeFocus(inputRef.current)
  }, [inputRef, onSubmit])
