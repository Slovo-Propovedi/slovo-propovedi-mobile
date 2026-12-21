import { readAppRoot } from './webTabCycle.dom'
import { isMergedBottomBarMarked } from './webTabCycle.markers'
import { resolveCyclePlan } from './webTabCycle.plan'
import { focusNextStop } from './webTabCycle.steps'

/**
 * Web forward exit of a content region (sliders) in the compact merged bottom
 * line: Tab leaves the last content stop for the next visual-order stop — the
 * left tab-bar circle — instead of jumping straight to the mini pill.
 * @param root - Page root the plan is resolved from.
 * @returns True only in the merged pose when the next stop took focus.
 */
export const focusMergedContentExit = (root: unknown = readAppRoot()): boolean => {
  const plan = resolveCyclePlan(root)
  if (!isMergedBottomBarMarked(plan.tabbar)) return false
  let lastScreen = -1
  plan.stops.forEach((stop, index) => {
    if (stop.kind === 'screen') lastScreen = index
  })
  if (lastScreen < 0) return false

  return focusNextStop(plan, lastScreen, root)
}
