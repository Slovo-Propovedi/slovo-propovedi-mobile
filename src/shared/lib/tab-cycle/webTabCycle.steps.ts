import { LIST_FOCUS_STOP_ATTRIBUTE } from '../list-navigation/containerMarker'
import { focusRegionEntryFor } from '../list-navigation/regionEntry'
import { containsOrEquals, focusDomNode, isRecord, readAppRoot } from './webTabCycle.dom'
import { backwardStepTarget } from './webTabCycle.pill'
import { type CyclePlan, type CycleStop, resolveCyclePlan } from './webTabCycle.plan'

const focusStopNode = (plan: CyclePlan, stop: CycleStop): boolean =>
  focusDomNode(stop.kind === 'tabbar' ? (plan.tabbarStop ?? stop.node) : stop.node)

const focusFirstStop = (plan: CyclePlan, root: unknown): boolean => {
  const first = plan.stops[0]
  if (first === undefined) return false
  if (first.kind === 'screen' && focusRegionEntryFor(first.node, root)) return true

  return focusDomNode(first.node)
}

const focusLastStop = (plan: CyclePlan): boolean => {
  const last = plan.stops[plan.stops.length - 1]
  if (last === undefined) return false
  if (last.kind === 'pill') return focusDomNode(plan.pillEntry ?? backwardStepTarget(last.node))

  return focusStopNode(plan, last)
}

/**
 * Enters the cycle from outside its stops at its visual edge (forward: first
 * stop via region entry; backward: last stop).
 * @param plan - Resolved page cycle.
 * @param shift - True for Shift+Tab.
 * @param root - Page root for region-entry resolution.
 * @returns True when a stop took focus.
 */
export const focusCycleEdge = (plan: CyclePlan, shift: boolean, root: unknown): boolean =>
  shift ? focusLastStop(plan) : focusFirstStop(plan, root)

/**
 * Moves focus to the stop after `fromIndex`, wrapping to the page top.
 * Forward entry into the pill focuses the island; wrap uses region entry.
 * @param plan - Resolved page cycle.
 * @param fromIndex - Current stop index.
 * @param root - Page root for region-entry resolution.
 * @returns True when a stop took focus.
 */
export const focusNextStop = (plan: CyclePlan, fromIndex: number, root: unknown): boolean => {
  const next = plan.stops[fromIndex + 1]
  if (next === undefined) return focusFirstStop(plan, root)

  return focusStopNode(plan, next)
}

/**
 * Moves focus to the stop before `fromIndex`, wrapping to the page end at the
 * start. Entering the pill backward lands on its remembered member (then the
 * next Shift+Tab returns to the island).
 * @param plan - Resolved page cycle.
 * @param fromIndex - Current stop index.
 * @returns True when a stop took focus.
 */
export const focusPreviousStop = (plan: CyclePlan, fromIndex: number): boolean => {
  const previous = plan.stops[fromIndex - 1]
  if (previous === undefined) return focusLastStop(plan)
  if (previous.kind === 'pill')
    return focusDomNode(plan.pillEntry ?? backwardStepTarget(previous.node))

  return focusStopNode(plan, previous)
}

const isListStopNode = (node: unknown): boolean => {
  if (!isRecord(node) || typeof node.getAttribute !== 'function') return false

  return node.getAttribute(LIST_FOCUS_STOP_ATTRIBUTE) !== null
}

/**
 * Web Tab exit of a roving list: jumps past the list's stop so rows are
 * skipped and the page order holds (compact: pill → tab bar → back → cluster;
 * on wide the stop after the pill is the back button, then tab bar → cluster).
 * @param root - Page root the plan is resolved from.
 * @param container - List wrapper element whose rows are skipped.
 * @param shift - True for Shift+Tab (backward exit).
 * @returns True when a cycle stop took focus.
 */
export const focusCycleExitFromList = (
  root: unknown,
  container: unknown,
  shift: boolean,
): boolean => {
  const plan = resolveCyclePlan(root)
  const screenInside: number[] = []
  const markedInside: number[] = []
  plan.stops.forEach((stop, index) => {
    if (stop.kind !== 'screen' || !containsOrEquals(container, stop.node)) return
    screenInside.push(index)
    if (isListStopNode(stop.node)) markedInside.push(index)
  })
  const inside = markedInside.length > 0 ? markedInside : screenInside
  if (inside.length === 0) return false
  const lastInside = inside[inside.length - 1]
  const isSkippedListStop = (index: number): boolean =>
    markedInside.length > 0 && markedInside.includes(index)
  if (!shift) return focusNextStop(plan, lastInside, root)
  let previous = lastInside - 1
  while (previous >= 0 && isSkippedListStop(previous)) previous -= 1

  return focusPreviousStop(plan, previous + 1)
}

/**
 * Fallback backward exit from the mini pill island when the preceding content
 * region has no usable entry: lands on the plan stop before the pill, or wraps
 * to the page end when the pill is the first stop.
 * @param anchor - Pill island element.
 * @param root - Page root the plan is resolved from.
 * @returns True when a stop took focus.
 */
export const focusPreviousCycleStopFromPill = (
  anchor: unknown,
  root: unknown = readAppRoot(),
): boolean => {
  const plan = resolveCyclePlan(root)
  const index = plan.stops.findIndex(
    stop =>
      stop.kind === 'pill' &&
      (containsOrEquals(stop.node, anchor) || containsOrEquals(plan.pill, anchor)),
  )
  if (index < 0) return false

  return focusPreviousStop(plan, index)
}
