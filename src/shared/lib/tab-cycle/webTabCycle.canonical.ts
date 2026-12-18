import { focusRegionEntryFor } from '../list-navigation/regionEntry'
import { consumeCycleKey, type CycleKeyEvent, focusAndConsume } from './webTabCycle.boundary'
import { containsOrEquals } from './webTabCycle.dom'
import { backwardStepTarget, type CycleState, findMarkedEntryMember } from './webTabCycle.wrap'

interface CanonicalCycleContext {
  chrome: { first: unknown; second: unknown }
  event: CycleKeyEvent
  root: unknown
  shift: boolean
  state: CycleState
  tabbables: unknown[]
  tabbarStop: unknown
  target: unknown
}

export const isRovingIslandTarget = (target: unknown): boolean =>
  findMarkedEntryMember(target) !== null

const nextTabStopAfter = (tabbables: unknown[], node: unknown): null | unknown => {
  const index = tabbables.findIndex(stop => containsOrEquals(stop, node))
  if (index < 0) return null

  return tabbables[index + 1] ?? null
}

const isMemberOf = (island: null | unknown, target: unknown): boolean =>
  island !== null && island !== undefined && target !== island && containsOrEquals(island, target)

const focusHopAndConsume = (
  state: CycleState,
  destination: unknown,
  event: CycleKeyEvent,
): boolean => focusAndConsume(state, destination, event, null, null)

const handleForwardHop = (context: CanonicalCycleContext, lastContent: null | unknown): boolean => {
  const { chrome, event, root, state, tabbables, tabbarStop, target } = context
  if (containsOrEquals(chrome.first, target)) return focusHopAndConsume(state, tabbarStop, event)
  if (containsOrEquals(tabbarStop, target) || containsOrEquals(target, tabbarStop))
    return focusHopAndConsume(state, chrome.second, event)
  if (containsOrEquals(chrome.second, target)) {
    const next = nextTabStopAfter(tabbables, target)
    if (next === null || !focusRegionEntryFor(next, root)) return false
    consumeCycleKey(event)

    return true
  }
  if (lastContent !== null && target === lastContent) {
    if (isRovingIslandTarget(lastContent)) return false

    return focusHopAndConsume(state, chrome.first, event)
  }
  if (isMemberOf(lastContent, target)) return focusHopAndConsume(state, chrome.first, event)

  return false
}

const handleBackwardHop = (
  context: CanonicalCycleContext,
  lastContent: null | unknown,
): boolean => {
  const { chrome, event, state, tabbarStop, target } = context
  if (containsOrEquals(chrome.first, target)) {
    if (lastContent === null) return false

    return focusHopAndConsume(state, backwardStepTarget(lastContent), event)
  }
  if (containsOrEquals(chrome.second, target)) return focusHopAndConsume(state, tabbarStop, event)
  if (containsOrEquals(tabbarStop, target) || containsOrEquals(target, tabbarStop))
    return focusHopAndConsume(state, chrome.first, event)

  return false
}

/**
 * Wide two-chrome canonical cycle: chrome1 → tabbar → chrome2 → content →
 * pill island → pill member → wrap → chrome1, with the exact reverse backward.
 * Hops never install the legacy wrap continuation.
 * @param context - Key event, cycle state, tab stops and resolved chrome pair.
 * @returns True when the cycle consumed the key; false lets natural order run.
 */
export const handleCanonicalTab = (context: CanonicalCycleContext): boolean => {
  context.state.wrappedTarget = null
  context.state.wrappedDirection = null
  const { chrome, tabbables, tabbarStop } = context
  const contentStops = tabbables.filter(
    stop => stop !== chrome.first && stop !== chrome.second && stop !== tabbarStop,
  )
  const lastContent = contentStops[contentStops.length - 1] ?? null

  return context.shift
    ? handleBackwardHop(context, lastContent)
    : handleForwardHop(context, lastContent)
}
