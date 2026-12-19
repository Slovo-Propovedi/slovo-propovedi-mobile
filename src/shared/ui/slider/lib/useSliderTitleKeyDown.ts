import { useCallback } from 'react'
import { type SliderFocusHandleRef } from './sliderFocus.types'
import { handleSliderTitleKeyDown } from './sliderKeyEvent'
import { type SliderTabExit } from './sliderTabExit.types'

/**
 * Web section-header keydown: arrows walk the slider chain and Tab leaves the
 * region through the shared tab exits (pill / last cluster control).
 * @param focusHandleRef - Published slider focus handle.
 * @param isSuspended - Expanded player owns the arrows.
 * @param tabExit - Region tab-exit callables.
 * @returns Header keydown handler.
 */
export const useSliderTitleKeyDown = (
  focusHandleRef: SliderFocusHandleRef,
  isSuspended: boolean,
  tabExit: SliderTabExit,
): ((event: unknown) => void) =>
  useCallback(
    (event: unknown) =>
      void handleSliderTitleKeyDown(event, focusHandleRef.current, isSuspended, tabExit),
    [focusHandleRef, isSuspended, tabExit],
  )
