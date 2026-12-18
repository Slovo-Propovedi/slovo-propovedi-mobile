import {
  containsOrEquals,
  findNodeIndex,
  focusDomNode,
  isRecord,
  TABBAR_CYCLE_GROUP_SELECTOR,
} from './webTabCycle.dom'
import { findTopRightTabCycleTarget } from './webTabCycle.targets'
import { backwardEndTarget, backwardStepTarget, type CycleState } from './webTabCycle.wrap'

export interface BoundaryCycleContext {
  event: CycleKeyEvent
  root: unknown
  shift: boolean
  state: CycleState
  tabbables: unknown[]
  target: unknown
}

export interface CycleKeyEvent {
  altKey?: boolean
  ctrlKey?: boolean
  key: string
  metaKey?: boolean
  preventDefault: () => void
  shiftKey?: boolean
  stopPropagation?: () => void
  target?: unknown
}

export const consumeCycleKey = (event: CycleKeyEvent): void => {
  event.preventDefault()
  event.stopPropagation?.()
}

export const focusAndConsume = (
  state: CycleState,
  destination: unknown,
  event: CycleKeyEvent,
  nextTarget: unknown,
  direction: 'backward' | 'forward' | null,
): boolean => {
  if (!focusDomNode(destination)) return false
  state.wrappedTarget = nextTarget
  state.wrappedDirection = direction
  consumeCycleKey(event)

  return true
}

const resolveTabBarStop = (target: unknown, tabbables: unknown[]): unknown => {
  if (!isRecord(target) || typeof target.closest !== 'function') return target
  const tabbar = target.closest(TABBAR_CYCLE_GROUP_SELECTOR)
  if (tabbar === null || tabbar === undefined) return target

  return tabbables.find(node => containsOrEquals(tabbar, node)) ?? target
}

/**
 * Resolves the effective tab stop of a key target: a roving tab bar member
 * shares the group's single native stop (active tab or search pill).
 * @param target - Event target element.
 * @param tabbables - Ordered page tab stops.
 * @returns The cycle stop that owns the target.
 */
export const resolveCycleStop = (target: unknown, tabbables: unknown[]): unknown =>
  resolveTabBarStop(target, tabbables)

const getIdleBoundaryTarget = (
  target: unknown,
  tabbables: unknown[],
  shift: boolean,
  root: unknown,
): null | unknown => {
  const index = findNodeIndex(tabbables, target)
  if (index < 0) return null
  const isBoundary = shift ? index === 0 : index === tabbables.length - 1
  if (!isBoundary) return null

  return findTopRightTabCycleTarget(root)
}

// Boundary wrap through the page's top-right target: Tab on the last (or
// Shift+Tab on the first) stop lands there, and Tab on the target itself wraps
// directly to the opposite end.
export const handleBoundaryWrap = ({
  event,
  root,
  shift,
  state,
  tabbables,
  target,
}: BoundaryCycleContext): boolean | null => {
  const topRight = getIdleBoundaryTarget(target, tabbables, shift, root)
  if (topRight === null) return null
  if (!containsOrEquals(topRight, target))
    return focusAndConsume(state, topRight, event, topRight, shift ? 'backward' : 'forward')
  const destination = shift ? backwardEndTarget(tabbables) : tabbables[0]
  if (destination === undefined || containsOrEquals(destination, target)) return false

  return focusAndConsume(state, destination, event, destination, shift ? 'backward' : 'forward')
}

// Shift+Tab into a preceding roving group enters its remembered member instead
// of its container (the pill button before the island).
export const focusPrecedingGroupEntry = (
  event: CycleKeyEvent,
  state: CycleState,
  target: unknown,
  tabbables: unknown[],
): boolean => {
  const targetIndex = findNodeIndex(tabbables, target)
  if (targetIndex <= 0) return false
  const previous = tabbables[targetIndex - 1]
  const entry = backwardStepTarget(previous)
  if (entry === previous) return false

  return focusAndConsume(state, entry, event, null, null)
}
