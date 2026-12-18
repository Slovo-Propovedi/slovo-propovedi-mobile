import { useCallback } from 'react'
import { useWebFocusAction } from '../../../lib/list-navigation/webFocusHooks'
import { type SliderFocusHandleRef } from './sliderFocus.types'
import { handleSliderTitleKeyDown } from './sliderKeyEvent'

/**
 * Web section-header keydown: ArrowDown enters the slider's first card, Tab
 * exits to the mini-player pill (the chip's «Tab — к плееру» contract).
 * @param focusHandleRef - Published slider focus handle.
 * @param isSuspended - Expanded player owns the arrows.
 * @returns Header keydown handler.
 */
export const useSliderTitleKeyDown = (
  focusHandleRef: SliderFocusHandleRef,
  isSuspended: boolean,
): ((event: unknown) => void) => {
  const focusPill = useWebFocusAction('miniPill')

  return useCallback(
    (event: unknown) =>
      void handleSliderTitleKeyDown(event, focusHandleRef.current, isSuspended, focusPill),
    [focusHandleRef, focusPill, isSuspended],
  )
}
