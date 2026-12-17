import { useMemo, useRef } from 'react'
import { type TvModalFocusInputState } from './tvModalFocusContext'

/**
 * Synchronous focus markers shared inside one TV modal scope: input focus, the
 * pending per-direction routes onto the input and the key-up that landed focus
 * on the input.
 * @returns Stable marker controller for the scope provider.
 */
export const useTvModalInputFocusState = (): TvModalFocusInputState => {
  const inputRoutesRef = useRef({ down: false, up: false })
  const inputFocusedRef = useRef(false)
  const ignoreNextKeyUpRef = useRef(false)

  return useMemo(
    () => ({
      clearInputRoutes: () => {
        inputRoutesRef.current.down = false
        inputRoutesRef.current.up = false
      },
      hasActiveInputRoute: () => inputRoutesRef.current.down || inputRoutesRef.current.up,
      isInputFocused: () => inputFocusedRef.current,
      isInputRouteActive: direction => inputRoutesRef.current[direction],
      isKeyUpIgnored: () => ignoreNextKeyUpRef.current,
      setInputFocused: (focused: boolean) => {
        inputFocusedRef.current = focused
      },
      setInputRouteActive: (direction, active: boolean) => {
        inputRoutesRef.current[direction] = active
      },
      setKeyUpIgnored: (ignored: boolean) => {
        ignoreNextKeyUpRef.current = ignored
      },
    }),
    [],
  )
}
