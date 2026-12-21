import { useEffect, useMemo, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { markArrowHintGroup } from '../../../lib/arrow-group/arrowHint'
import { useRegionEntryPublisher } from '../../../lib/list-navigation/regionEntry'
import { focusSliderRegionEntry } from '../../../lib/list-navigation/sliderRegionEntry'
import { useWebFocusAction } from '../../../lib/list-navigation/webFocusHooks'
import { type SliderFocusHandle } from './sliderFocus.types'
import { registerSliderHandle } from './sliderHandleRegistry'
import { type SliderTabExit } from './sliderTabExit.types'
import { exitSliderRegionBackward, exitSliderRegionForward } from './sliderTabExits'
import { useSliderKeyboardNavigation } from './useSliderKeyboardNavigation'
import { useSliderTitleKeyDown } from './useSliderTitleKeyDown'

interface SliderKeyboardWiringOptions {
  isSuspended: boolean
}

/**
 * Web keyboard wiring of one slider: tab exits (pill / last cluster control),
 * focus-handle publication shared with its cards and the neighbour-root
 * registration needed by header ArrowUp.
 * @param options - Suspension flag (expanded player owns the keys).
 * @param options.isSuspended - Whether another surface owns the arrow keys.
 * @returns Focus handle ref, root ref and keyboard handlers to spread/serve.
 */
export const useSliderKeyboardWiring = ({ isSuspended }: SliderKeyboardWiringOptions) => {
  const focusHandleRef = useRef<null | SliderFocusHandle>(null)
  const rootRef = useRef<null | ViewInstance>(null)
  const focusPill = useWebFocusAction('miniPill')
  const tabExit = useMemo<SliderTabExit>(
    () => ({
      exitBackward: exitSliderRegionBackward,
      exitForward: exitSliderRegionForward,
      focusPill,
    }),
    [focusPill],
  )
  useEffect(() => {
    const root = rootRef.current
    if (root === null) return
    markArrowHintGroup(root, 'slider')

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
