import { focusRegionEntryFor } from '../list-navigation/regionEntry'
import { consumeCycleKey, type CycleKeyEvent } from './webTabCycle.boundary'
import { containsOrEquals } from './webTabCycle.dom'
import { type TabCycleChrome } from './webTabCycle.targets'
import { type CycleState, findMarkedEntryMember } from './webTabCycle.wrap'

interface CanonicalCycleContext {
  chrome: TabCycleChrome
  event: CycleKeyEvent
  root: unknown
  shift: boolean
  state: CycleState
  tabbables: unknown[]
  target: unknown
}

export const isRovingIslandTarget = (target: unknown): boolean =>
  findMarkedEntryMember(target) !== null

const nextTabStopAfter = (tabbables: unknown[], node: unknown): null | unknown => {
  const index = tabbables.findIndex(stop => containsOrEquals(stop, node))
  if (index < 0) return null

  return tabbables[index + 1] ?? null
}

const clearWrapState = (state: CycleState): void => {
  state.wrappedTarget = null
  state.wrappedDirection = null
}

/**
 * Forward hop from the last cluster control into the content: the content
 * region's entry (remembered slider/list element with real-focus validation)
 * takes focus instead of the DOM-first element. The cluster walk, the boundary
 * wrap and the member → tab bar move stay natural; a hop never installs a wrap
 * continuation, so the next Tab continues through the content.
 * @param context - Key event, page cluster, tab stops and cycle state.
 * @returns True when the region entry took focus and consumed the key.
 */
export const handleCanonicalTab = (context: CanonicalCycleContext): boolean => {
  const { chrome, event, root, shift, state, tabbables, target } = context
  if (shift) return false
  if (!containsOrEquals(chrome.last, target)) return false
  const next = nextTabStopAfter(tabbables, target)
  if (next === null || !focusRegionEntryFor(next, root)) return false
  clearWrapState(state)
  consumeCycleKey(event)

  return true
}
