import { useCallback } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { useSliderFocusRing } from '../lib/useSliderFocusRing'
import { useSliderDpadGate } from '../slider-dpad-gate-context'

interface SliderItemFocusOptions {
  dpadEntryRef?: (node: null | ViewInstance) => void
  focusGate?: { onBlur: () => void; onFocus: (acceptFocus: () => void) => void }
  itemRef?: (instance: unknown) => void
  onSlideFocus?: () => void
}

export const useSliderItemFocus = ({
  dpadEntryRef,
  focusGate,
  itemRef,
  onSlideFocus,
}: SliderItemFocusOptions) => {
  const dpadGate = useSliderDpadGate()
  const focusRing = useSliderFocusRing(onSlideFocus)
  const nativeFocusable =
    Platform.OS === 'android' && dpadGate !== null ? dpadGate.isEntered : undefined
  const setItemRef = useCallback(
    (instance: null | ViewInstance) => {
      itemRef?.(instance)
      dpadEntryRef?.(instance)
    },
    [dpadEntryRef, itemRef],
  )
  const handlers = {
    onBlur: () => {
      focusRing.onBlur()
      focusGate?.onBlur()
    },
    onFocus: () => {
      if (focusGate) focusGate.onFocus(focusRing.onFocus)
      else focusRing.onFocus()
    },
  }

  return { handlers, isFocused: focusRing.isFocused, nativeFocusable, setItemRef }
}
