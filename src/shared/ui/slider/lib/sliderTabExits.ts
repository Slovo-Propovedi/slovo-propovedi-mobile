import { findAdjacentTabbableOutside } from '../../../lib/tab-cycle/webTabCycle.adjacent'
import {
  containsOrEquals,
  findTabCycleTabbables,
  focusDomNode,
  isRecord,
  readAppRoot,
  readQuery,
} from '../../../lib/tab-cycle/webTabCycle.dom'
import { readWebTabCycleWideLayout } from '../../../lib/tab-cycle/webTabCycle.layout'
import {
  findPrecedingChromeTarget,
  findTabCycleChrome,
} from '../../../lib/tab-cycle/webTabCycle.targets'

const SLIDER_ROOT_SELECTOR = '[data-testid="slider-root"]'

const isInsideSliderRoot = (node: unknown): boolean => {
  if (!isRecord(node)) return false
  const closest = Reflect.get(node, 'closest')
  if (typeof closest !== 'function') return false

  return Reflect.apply(closest, node, [SLIDER_ROOT_SELECTOR]) !== null
}

/**
 * Web Shift+Tab exit of the sliders region: jumps to the page's top-right
 * cluster so the region never roves backward between its own sliders.
 * @param root - Page root the target is resolved from.
 * @returns True when the top-right target took focus.
 */
export const exitSliderRegionBackward = (root: unknown = readAppRoot()): boolean => {
  const target = findPrecedingChromeTarget(root)

  return focusDomNode(target)
}

/**
 * Web forward Tab exit when the mini pill is absent: moves focus to the next
 * tab stop after the slider region (the active tab-bar stop). Returns true
 * when the key must be consumed; false only when the next natural tabbable is
 * already outside the region.
 * @param target - Currently focused region element (event target).
 * @param root - Page root used for the region and tab-stop queries.
 * @returns True when the key must be consumed by the region handler.
 */
export const exitSliderRegionForward = (
  target: unknown,
  root: unknown = readAppRoot(),
): boolean => {
  const chrome = findTabCycleChrome(root)
  if (readWebTabCycleWideLayout() && chrome !== null && chrome.second !== null)
    return focusDomNode(chrome.first)
  const sliderRoots = readQuery(root, SLIDER_ROOT_SELECTOR)
  const lastSliderRoot = sliderRoots[sliderRoots.length - 1]
  if (lastSliderRoot !== undefined) {
    const nextStop = findAdjacentTabbableOutside(root, lastSliderRoot, 'next')
    if (nextStop !== null && focusDomNode(nextStop)) return true
  }
  const tabbables = findTabCycleTabbables(root)
  const targetIndex = tabbables.findIndex(node => containsOrEquals(node, target))
  const nextNatural = targetIndex >= 0 ? tabbables[targetIndex + 1] : undefined
  if (nextNatural !== undefined && !isInsideSliderRoot(nextNatural)) return false

  return true
}
