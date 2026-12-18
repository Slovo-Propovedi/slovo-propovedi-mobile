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
import { readWebTabCycleWideLayout } from './webTabCycle.layout'
import { findTabBarCycleStop, findTabCycleChrome } from './webTabCycle.targets'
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

const shouldUseCanonical = (
  isWide: boolean,
  chrome: ReturnType<typeof findTabCycleChrome>,
  tabbarStop: null | unknown,
): boolean => isWide && chrome !== null && chrome.second !== null && tabbarStop !== null

// Tab past the last / Shift+Tab before the first lands on the page's top-right
// target; the next Tab continues from there to the page top. Wide two-chrome
// pages follow the visual canonical order instead (chrome1 → tabbar → chrome2).
export const createWebTabCycleController = (
  getRoot: () => unknown = readAppRoot,
  isWideLayout: () => boolean = readWebTabCycleWideLayout,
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
    const tabbarStop = findTabBarCycleStop(root, tabbables)
    if (shouldUseCanonical(isWideLayout(), chrome, tabbarStop) && chrome !== null)
      return handleCanonicalTab({
        chrome,
        event,
        root,
        shift,
        state,
        tabbables,
        tabbarStop,
        target,
      })
    const wrapped = wrappedDestination(state, target, tabbables, shift)
    if (wrapped !== undefined)
      return wrapped.usable ? focusAndConsume(state, wrapped.destination, event, null, null) : false
    const boundary = handleBoundaryWrap({ event, root, shift, state, tabbables, target })
    if (boundary !== null) return boundary
    if (!shift) return false

    return focusPrecedingGroupEntry(event, state, target, tabbables)
  }
}
