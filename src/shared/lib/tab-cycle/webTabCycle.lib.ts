import { isInsideListFocus } from './webTabCycle.adjacent'
import {
  type CycleKeyEvent,
  focusAndConsume,
  focusPrecedingGroupEntry,
  handleBoundaryWrap,
  resolveCycleStop,
} from './webTabCycle.boundary'
import { findTabCycleTabbables, isInsideOverlay, isRecord, readAppRoot } from './webTabCycle.dom'
import { type CycleState, wrappedDestination } from './webTabCycle.wrap'

const isCycleKeyEvent = (event: unknown): event is CycleKeyEvent =>
  isRecord(event) &&
  event.key === 'Tab' &&
  typeof event.preventDefault === 'function' &&
  !event.altKey &&
  !event.ctrlKey &&
  !event.metaKey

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
    const target = resolveCycleStop(event.target, tabbables)
    const wrapped = wrappedDestination(state, target, tabbables, shift)
    if (wrapped !== undefined)
      return wrapped.usable ? focusAndConsume(state, wrapped.destination, event, null, null) : false
    const boundary = handleBoundaryWrap({ event, root, shift, state, tabbables, target })
    if (boundary !== null) return boundary
    if (!shift) return false

    return focusPrecedingGroupEntry(event, state, target, tabbables)
  }
}
