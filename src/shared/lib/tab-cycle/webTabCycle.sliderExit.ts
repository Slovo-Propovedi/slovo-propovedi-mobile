import { isRecord } from './webTabCycle.dom'
import { resolveCyclePlan } from './webTabCycle.plan'
import { focusNextStop, focusPreviousStop } from './webTabCycle.steps'

const SLIDER_ROOT_SELECTOR = '[data-testid="slider-root"]'

const isInsideSliderRoot = (node: unknown): boolean =>
  isRecord(node) &&
  typeof node.closest === 'function' &&
  node.closest(SLIDER_ROOT_SELECTOR) !== null

/**
 * Web Tab exit of the sliders region: jumps over the whole region to the
 * neighboring page-cycle stop so a slider in any plan position (Listen's top
 * block, the playlist footer after the track-list row) exits along the page
 * order instead of a fixed chrome target or raw DOM adjacency.
 * @param root - Page root the plan is resolved from.
 * @param shift - True for Shift+Tab (backward exit).
 * @returns True when a cycle stop took focus; false when the plan has no
 *   slider stop (callers fall back to their legacy exit).
 */
export const focusCycleExitFromSliders = (root: unknown, shift: boolean): boolean => {
  const plan = resolveCyclePlan(root)
  const sliderIndexes: number[] = []
  plan.stops.forEach((stop, index) => {
    if (stop.kind === 'screen' && isInsideSliderRoot(stop.node)) sliderIndexes.push(index)
  })
  if (sliderIndexes.length === 0) return false
  if (shift) return focusPreviousStop(plan, sliderIndexes[0])

  return focusNextStop(plan, sliderIndexes[sliderIndexes.length - 1], root)
}
