import { isInsideListFocus } from './webTabCycle.adjacent'
import {
  type CycleKeyEvent,
  focusAndConsume,
  focusPrecedingGroupEntry,
  handleBoundaryWrap,
  resolveCycleStop,
} from './webTabCycle.boundary'
import { handleCanonicalTab, isRovingIslandTarget } from './webTabCycle.canonical'
import { findTabCycleTabbables, isInsideOverlay, isRecord, readAppRoot } from './webTabCycle.dom'
import { findTabCycleChrome } from './webTabCycle.targets'
import { type CycleState, wrappedDestination } from './webTabCycle.wrap'

const isCycleKeyEvent = (event: unknown): event is CycleKeyEvent =>
  isRecord(event) &&
  event.key === 'Tab' &&
  typeof event.preventDefault === 'function' &&
  !event.altKey &&
  !event.ctrlKey &&
  !event.metaKey

const resetWrapState = (state: CycleState): void => {
  state.wrappedTarget = null
  state.wrappedDirection = null
}

// Tab past the last / Shift+Tab before the first lands on the page's top
// cluster lead; the cluster then walks naturally into the content. Only the
// entry into a content region is an explicit hop (region entry memory).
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
    // Shift+Tab on a roving island belongs to the island's own key handler: it
    // asks the region-entry contract and falls back to natural order.
    if (shift && isRovingIslandTarget(target)) {
      resetWrapState(state)

      return false
    }
    const chrome = findTabCycleChrome(root)
    if (
      chrome !== null &&
      handleCanonicalTab({ chrome, event, root, shift, state, tabbables, target })
    )
      return true
    const wrapped = wrappedDestination(state, target, tabbables, shift)
    if (wrapped !== undefined)
      return wrapped.usable ? focusAndConsume(state, wrapped.destination, event, null, null) : false
    const boundary = handleBoundaryWrap({ event, root, shift, state, tabbables, target })
    if (boundary !== null) return boundary
    if (!shift) return false

    return focusPrecedingGroupEntry(event, state, target, tabbables)
  }
}
