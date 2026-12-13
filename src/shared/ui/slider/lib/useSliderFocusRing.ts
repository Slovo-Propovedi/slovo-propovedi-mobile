import { useCallback, useState } from 'react'
import { Platform } from 'react-native'
import { useIsKeyboardFocus } from '../../../lib/focus-visibility/useIsKeyboardFocus'

interface SliderFocusRingState {
  isFocused: boolean
  onBlur: () => void
  onFocus: () => void
}

/**
 * Tracks whether a slider control holds keyboard focus, for the web-only overlay ring.
 *
 * The ring has to be mounted inside the focused element (an outline would be
 * painted under its content), so the state lives with the consumer instead of
 * being consumed by a style callback. Native never reports a focus state here.
 * A pointer focus (a click) is deliberately ring-less: the ring marks roving
 * keyboard focus only, exactly like the browser's `:focus-visible`.
 * @param onFocused - Extra native focus side effect (D-pad row scroll); the
 *   ring state itself stays web-only.
 */
export const useSliderFocusRing = (onFocused?: () => void): SliderFocusRingState => {
  const [isFocused, setIsFocused] = useState(false)
  const isKeyboardFocus = useIsKeyboardFocus()

  const onFocus = useCallback(() => {
    setIsFocused(true)
    onFocused?.()
  }, [onFocused])
  const onBlur = useCallback(() => setIsFocused(false), [])

  return {
    isFocused: Platform.OS === 'web' && isFocused && isKeyboardFocus,
    onBlur,
    onFocus,
  }
}
