import { containsOrEquals, findNodeIndex } from './webTabCycle.dom'

export interface CycleState {
  wrappedDirection: 'backward' | 'forward' | null
  wrappedTarget: unknown
}

export const resetWrap = (state: CycleState) => {
  state.wrappedTarget = null
  state.wrappedDirection = null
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
  const last = tabbables[tabbables.length - 1]
  const destination = last === target ? tabbables[index - 1] : last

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
