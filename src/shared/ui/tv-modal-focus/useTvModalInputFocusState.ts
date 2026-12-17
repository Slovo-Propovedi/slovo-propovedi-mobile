import { useMemo, useRef } from 'react'
import { type TvModalFocusInputState } from './tvModalFocusContext'

/**
 * Synchronous focus markers shared inside one TV modal scope: the focused input
 * and the key-up that landed focus on it.
 * @returns Stable marker controller for the scope provider.
 */
export const useTvModalInputFocusState = (): TvModalFocusInputState => {
  const inputFocusedRef = useRef(false)
  const ignoreNextKeyUpRef = useRef(false)

  return useMemo(
    () => ({
      isKeyUpIgnored: () => ignoreNextKeyUpRef.current,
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
