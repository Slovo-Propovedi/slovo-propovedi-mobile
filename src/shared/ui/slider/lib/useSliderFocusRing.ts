import { useCallback, useState } from 'react'
import { Platform } from 'react-native'

interface SliderFocusRingState {
  isFocused: boolean
  onBlur: () => void
  onFocus: () => void
}

/**
 * Tracks whether a slider control holds focus, for the web-only overlay ring.
 *
 * The ring has to be mounted inside the focused element (an outline would be
 * painted under its content), so the state lives with the consumer instead of
 * being consumed by a style callback. Native never reports a focus state here.
 * @param onFocused - Extra native focus side effect (D-pad row scroll); the
 *   ring state itself stays web-only.
 */
export const useSliderFocusRing = (onFocused?: () => void): SliderFocusRingState => {
  const [isFocused, setIsFocused] = useState(false)

  const onFocus = useCallback(() => {
    setIsFocused(true)
    onFocused?.()
  }, [onFocused])
  const onBlur = useCallback(() => setIsFocused(false), [])

  return { isFocused: Platform.OS === 'web' && isFocused, onBlur, onFocus }
}
