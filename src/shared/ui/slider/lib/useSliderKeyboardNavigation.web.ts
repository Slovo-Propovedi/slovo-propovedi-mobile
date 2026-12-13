import { useCallback } from 'react'
import {
  type SliderKeyboardNavigationOptions,
  type SliderKeyboardNavigationProps,
} from './useSliderKeyboardNavigation.types'
import { type SliderStepDirection } from './webSliderFling'

const KEY_STEPS: Record<string, SliderStepDirection> = {
  ArrowLeft: 'previous',
  ArrowRight: 'next',
}

interface SliderKeyEvent {
  key: string
  preventDefault: () => void
  stopPropagation?: () => void
}

// react-native-web hands the raw DOM KeyboardEvent to View.onKeyDown; parse it
// at the boundary instead of trusting untyped props downstream.
const isSliderKeyEvent = (event: unknown): event is SliderKeyEvent => {
  if (typeof event !== 'object' || event === null) return false
  if (!('key' in event) || !('preventDefault' in event)) return false

  return typeof event.key === 'string' && typeof event.preventDefault === 'function'
}

// Web-only: the slider root consumes ArrowLeft/ArrowRight as one snap step so a
// focused slide can be browsed with the keyboard.
export const useSliderKeyboardNavigation = ({
  glideByStepRef,
  isSuspended,
}: SliderKeyboardNavigationOptions): SliderKeyboardNavigationProps => {
  const onKeyDown = useCallback(
    (event: unknown) => {
      // The expanded player owns the arrows: stay inert and let the event reach it.
      if (isSuspended) return
      if (!isSliderKeyEvent(event)) return
      const direction = KEY_STEPS[event.key]
      if (direction === undefined) return
      // The list reports false at the end of the run or before it measured its
      // snap offsets; the key then belongs to the page, not to the slider.
      if (!glideByStepRef.current?.(direction)) return

      // Stop the browser's horizontal page scroll and the window-level player
      // shortcuts from acting on a key the slider already handled.
      event.preventDefault()
      event.stopPropagation?.()
    },
    [glideByStepRef, isSuspended],
  )

  return { onKeyDown }
}
