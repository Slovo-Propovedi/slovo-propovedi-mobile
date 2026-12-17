import { useMemo, useRef } from 'react'
import { type TvModalFocusInputState } from './tvModalFocusContext'

/**
 * Synchronous focus markers shared inside one TV modal scope: input focus, the
 * pending dismiss route and the key-up that landed focus on the input.
 * @returns Stable marker controller for the scope provider.
 */
export const useTvModalInputFocusState = (): TvModalFocusInputState => {
  const dismissActiveRef = useRef(false)
  const inputFocusedRef = useRef(false)
  const ignoreNextKeyUpRef = useRef(false)

  return useMemo(
    () => ({
      isDismissActive: () => dismissActiveRef.current,
      isInputFocused: () => inputFocusedRef.current,
      isKeyUpIgnored: () => ignoreNextKeyUpRef.current,
      setDismissActive: (active: boolean) => {
        dismissActiveRef.current = active
      },
      setInputFocused: (focused: boolean) => {
        inputFocusedRef.current = focused
      },
      setKeyUpIgnored: (ignored: boolean) => {
        ignoreNextKeyUpRef.current = ignored
      },
    }),
    [],
  )
}
