import { DOM_ARROW_GROUP_ENTRY_ATTRIBUTE } from '../arrow-group/domArrowGroupMemory.lib'
import { containsOrEquals, findNodeIndex, isRenderedElement, readQuery } from './webTabCycle.dom'

const ENTRY_MARKER_SELECTOR = `[${DOM_ARROW_GROUP_ENTRY_ATTRIBUTE}="true"]`

export interface CycleState {
  wrappedDirection: 'backward' | 'forward' | null
  wrappedTarget: unknown
}

const resetWrap = (state: CycleState) => {
  state.wrappedTarget = null
  state.wrappedDirection = null
}

/**
 * Finds the marked entry member of a roving group container (its remembered
 * button, which stays `tabindex=-1` natively but is the backward wrap target).
 * @param container - Group container element.
 * @returns The marked member, or null when the container has none.
 */
export const findMarkedEntryMember = (container: unknown): null | unknown =>
  readQuery(container, ENTRY_MARKER_SELECTOR).find(isRenderedElement) ?? null

// Reverse Tab enters a roving group through its remembered button instead of
// its container (island), mirroring the forward button → exit step: the next
// Shift+Tab returns to the island. A plain tab stop passes through untouched.
export const backwardStepTarget = (node: unknown): unknown => findMarkedEntryMember(node) ?? node

// The backward end stops at the pill's remembered button when the last tab
// stop is a roving group container, so reverse Tab enters the group before
// its island (and Shift+Tab from that button returns to the island).
export const backwardEndTarget = (tabbables: unknown[]): unknown => {
  const last = tabbables[tabbables.length - 1]

  return backwardStepTarget(last)
}

const continuationAfterWrap = (
  target: unknown,
  tabbables: unknown[],
  shift: boolean,
): { destination: unknown; usable: boolean } => {
  const index = findNodeIndex(tabbables, target)
  if (index < 0) return { destination: undefined, usable: false }
  if (!shift) {
    const destination = tabbables[0] === target ? tabbables[index + 1] : tabbables[0]

    return { destination, usable: destination !== undefined }
  }
  const last = backwardEndTarget(tabbables)
  const previous = last === target ? tabbables[index - 1] : last
  const destination = previous === undefined ? undefined : backwardStepTarget(previous)

  return { destination, usable: destination !== undefined }
}

/**
 * Resolves the next stop after a wrap through the page's top-right target.
 * Both directions continue past the hinge: forward returns to the page top,
 * backward to the page end — so Tab after a Shift+Tab wrap (and vice versa)
 * moves instead of falling through to the browser default.
 * @param state - Wrap state carried between consecutive Tab presses.
 * @param target - Element that currently owns focus.
 * @param tabbables - Ordered page tab stops for this cycle.
 * @param shift - True for Shift+Tab (backward continuation).
 * @returns Destination and usability, or undefined when no wrap is active.
 */
export const wrappedDestination = (
  state: CycleState,
  target: unknown,
  tabbables: unknown[],
  shift: boolean,
): { destination: unknown; usable: boolean } | undefined => {
  if (state.wrappedTarget === null || !containsOrEquals(state.wrappedTarget, target)) {
    resetWrap(state)

    return undefined
  }
  resetWrap(state)

  return continuationAfterWrap(target, tabbables, shift)
}
