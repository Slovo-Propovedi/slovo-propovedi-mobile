import { findAdjacentTabbableOutside } from '../../../lib/tab-cycle/webTabCycle.adjacent'
import {
  containsOrEquals,
  findTabCycleTabbables,
  focusDomNode,
  isRecord,
  readAppRoot,
  readQuery,
} from '../../../lib/tab-cycle/webTabCycle.dom'
import { focusCycleExitFromSliders } from '../../../lib/tab-cycle/webTabCycle.sliderExit'
import { findTabCycleClusterLast } from '../../../lib/tab-cycle/webTabCycle.targets'

const SLIDER_ROOT_SELECTOR = '[data-testid="slider-root"]'

const isInsideSliderRoot = (node: unknown): boolean => {
  if (!isRecord(node)) return false
  const closest = Reflect.get(node, 'closest')
  if (typeof closest !== 'function') return false

  return Reflect.apply(closest, node, [SLIDER_ROOT_SELECTOR]) !== null
}

/**
 * Web Shift+Tab exit of the sliders region: jumps to the page-cycle stop
 * before the region (on Listen this wraps to the cluster's last control; on
 * the playlist it lands the track-list row) so the region never roves backward
 * between its own sliders. Without slider stops in the plan it falls back to
 * the cluster's last control; without chrome stops the key falls through to
 * the natural order.
 * @param root - Page root the target is resolved from.
 * @returns True when the exit stop took focus.
 */
export const exitSliderRegionBackward = (root: unknown = readAppRoot()): boolean => {
  if (focusCycleExitFromSliders(root, true)) return true
  const target = findTabCycleClusterLast(root)

  return focusDomNode(target)
}

/**
 * Web forward Tab exit: moves focus to the next page-cycle stop after the
 * slider region (the mini pill stop when the page has one; compact then
 * reaches the tab-bar stop, on wide the stop after the pill is the back
 * button, then the tab bar). Falls back to the raw adjacent
 * tab stop outside the last slider root when the plan has no slider stops.
 * Returns true when the key must be consumed; false only when the next natural
 * tabbable is already outside the region.
 * @param target - Currently focused region element (event target).
 * @param root - Page root used for the region and tab-stop queries.
 * @returns True when the key must be consumed by the region handler.
 */
export const exitSliderRegionForward = (
  target: unknown,
  root: unknown = readAppRoot(),
): boolean => {
  if (focusCycleExitFromSliders(root, false)) return true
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
