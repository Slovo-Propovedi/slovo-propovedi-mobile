import { isInsideListFocus } from './webTabCycle.adjacent'
import {
  containsOrEquals,
  findNodeIndex,
  findTabCycleTabbables,
  focusDomNode,
  isInsideOverlay,
  isRecord,
  readAppRoot,
} from './webTabCycle.dom'
import { findTopRightTabCycleTarget } from './webTabCycle.targets'
import { backwardEndTarget, type CycleState, wrappedDestination } from './webTabCycle.wrap'

interface CycleKeyEvent {
  altKey?: boolean
  ctrlKey?: boolean
  key: string
  metaKey?: boolean
  preventDefault: () => void
  shiftKey?: boolean
  stopPropagation?: () => void
  target?: unknown
}

const isCycleKeyEvent = (event: unknown): event is CycleKeyEvent =>
  isRecord(event) &&
  event.key === 'Tab' &&
  typeof event.preventDefault === 'function' &&
  !event.altKey &&
  !event.ctrlKey &&
  !event.metaKey

const focusAndConsume = (
  state: CycleState,
  destination: unknown,
  event: CycleKeyEvent,
  nextTarget: unknown,
  direction: 'backward' | 'forward' | null,
): boolean => {
  if (!focusDomNode(destination)) return false
  state.wrappedTarget = nextTarget
  state.wrappedDirection = direction
  event.preventDefault()
  event.stopPropagation?.()

  return true
}

const getIdleBoundaryTarget = (
  event: CycleKeyEvent,
  tabbables: unknown[],
  shift: boolean,
  root: unknown,
): null | unknown => {
  const index = findNodeIndex(tabbables, event.target)
  if (index < 0) return null
  const isBoundary = shift ? index === 0 : index === tabbables.length - 1
  if (!isBoundary) return null

  return findTopRightTabCycleTarget(root)
}

// Tab past the last / Shift+Tab before the first lands on the page's top-right
// target; the next Tab continues from there to the page top.
export const createWebTabCycleController = (
  getRoot: () => unknown = readAppRoot,
): ((event: unknown) => boolean) => {
  const state: CycleState = { wrappedDirection: null, wrappedTarget: null }

  return (event: unknown): boolean => {
    if (!isCycleKeyEvent(event)) return false
    if (isInsideOverlay(event.target) || isInsideListFocus(event.target)) return false
    const shift = event.shiftKey === true
    const root = getRoot()
    const tabbables = findTabCycleTabbables(root)
    if (tabbables.length === 0) return false
    const wrapped = wrappedDestination(state, event.target, tabbables, shift)
    if (wrapped !== undefined)
      return wrapped.usable ? focusAndConsume(state, wrapped.destination, event, null, null) : false

    const topRight = getIdleBoundaryTarget(event, tabbables, shift, root)
    if (topRight === null) return false
    // Already standing on the wrap target: wrap directly to the other end.
    if (containsOrEquals(topRight, event.target)) {
      const destination = shift ? backwardEndTarget(tabbables) : tabbables[0]
      if (destination === undefined || containsOrEquals(destination, event.target)) return false

      return focusAndConsume(state, destination, event, destination, shift ? 'backward' : 'forward')
    }

    return focusAndConsume(state, topRight, event, topRight, shift ? 'backward' : 'forward')
  }
}
