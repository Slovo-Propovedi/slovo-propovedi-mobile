import { useEffect, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { useRegionEntryPublisher } from '../../../lib/list-navigation/regionEntry'
import { focusSliderRegionEntry } from '../../../lib/list-navigation/sliderRegionEntry'
import { type SliderFocusHandle } from './sliderFocus.types'
import { registerSliderHandle } from './sliderHandleRegistry'
import { type SliderTabExit } from './sliderTabExit.types'
import { exitSliderRegionBackward, exitSliderRegionForward } from './sliderTabExits'
import { useSliderKeyboardNavigation } from './useSliderKeyboardNavigation'
import { useSliderTitleKeyDown } from './useSliderTitleKeyDown'

interface SliderKeyboardWiringOptions {
  isSuspended: (() => boolean) | boolean
}

// Plan-aware exits already land the neighboring stop (pill, merged bottom-line
// circle, cluster wrap, or previous content row), so no separate pill action.
const SLIDER_TAB_EXIT: SliderTabExit = {
  exitBackward: exitSliderRegionBackward,
  exitForward: exitSliderRegionForward,
  focusPill: null,
}

/**
 * Web keyboard wiring of one slider: plan-aware tab exits, focus-handle
 * publication shared with its cards and the neighbour-root registration needed
 * by header ArrowUp.
 * @param options - Suspension flag (expanded player owns the keys).
 * @param options.isSuspended - Whether another surface owns the arrow keys.
 * @returns Focus handle ref, root ref and keyboard handlers to spread/serve.
 */
export const useSliderKeyboardWiring = ({ isSuspended }: SliderKeyboardWiringOptions) => {
  const focusHandleRef = useRef<null | SliderFocusHandle>(null)
  const rootRef = useRef<null | ViewInstance>(null)
  const tabExit = SLIDER_TAB_EXIT
  useEffect(() => {
    const root = rootRef.current
    if (root === null) return

    return registerSliderHandle(root, () => focusHandleRef.current)
  }, [])
  useRegionEntryPublisher({
    focusEntry: root => focusSliderRegionEntry(root),
    getAnchor: () => rootRef.current,
    kind: 'sliders',
  })
  const keyboardNavigation = useSliderKeyboardNavigation({
    focusHandleRef,
    isSuspended,
    tabExit,
  })
  const handleTitleKeyDown = useSliderTitleKeyDown(focusHandleRef, isSuspended, tabExit)

  return { focusHandleRef, handleTitleKeyDown, keyboardNavigation, rootRef }
}
