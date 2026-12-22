import { focusDomNode } from '../../../lib/tab-cycle/webTabCycle.dom'
import {
  findSliderEdgeTitleNode,
  findSliderRootNode,
  findSliderTitleNode,
} from './sliderAdjacentTitle'
import { getSliderHandle } from './sliderHandleRegistry'

/**
 * Web header ArrowUp target: the previous slider's remembered entry card
 * (`focusEntry`), falling back to its header when that slider has no mounted
 * card. At the first slider the block's outer boundary wraps to the last
 * slider's last card (or its header when no card is mounted).
 * @param from - Currently focused header DOM node.
 * @returns True when a target took focus.
 */
export const focusPreviousSliderEntry = (from: unknown): boolean => {
  const previousTitle = findSliderTitleNode(from, 'prev')
  if (previousTitle !== null) {
    const previousHandle = getSliderHandle(findSliderRootNode(previousTitle))
    if (previousHandle?.focusEntry?.() === true) return true

    return focusDomNode(previousTitle)
  }
  const lastTitle = findSliderEdgeTitleNode(from, 'last')
  if (lastTitle === null) return false
  const lastHandle = getSliderHandle(findSliderRootNode(lastTitle))
  if (lastHandle !== undefined && lastHandle !== null && lastHandle.itemCount > 0) {
    lastHandle.focusItem(lastHandle.itemCount - 1)

    return true
  }

  return focusDomNode(lastTitle)
}
