import { focusDomNode } from '../../../lib/tab-cycle/webTabCycle.dom'
import { findSliderRootNode, findSliderTitleNode } from './sliderAdjacentTitle'
import { getSliderHandle } from './sliderHandleRegistry'

/**
 * Web header ArrowUp target: the previous slider's remembered entry card
 * (`focusEntry`), falling back to its header when that slider has no mounted
 * card. Returns false for the first slider in the document (clamped).
 * @param from - Currently focused header DOM node.
 * @returns True when a target took focus.
 */
export const focusPreviousSliderEntry = (from: unknown): boolean => {
  const previousTitle = findSliderTitleNode(from, 'prev')
  if (previousTitle === null) return false
  const previousHandle = getSliderHandle(findSliderRootNode(previousTitle))
  if (previousHandle?.focusEntry?.() === true) return true

  return focusDomNode(previousTitle)
}
