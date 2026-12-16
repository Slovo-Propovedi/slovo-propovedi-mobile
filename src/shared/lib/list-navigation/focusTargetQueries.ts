import { useAtom } from '@reatom/npm-react'
import { type ViewInstance } from 'react-native'
import { type FocusTargetSlot, type FocusTargetStacks, focusTargetStacksAtom } from './focusTargets'

const topTarget = (stacks: FocusTargetStacks, slot: FocusTargetSlot): number | undefined => {
  const slotStack = stacks[slot]

  return slotStack.length === 0 ? undefined : slotStack[slotStack.length - 1].viewId
}

const topNode = (stacks: FocusTargetStacks, slot: FocusTargetSlot): null | ViewInstance => {
  const slotStack = stacks[slot]

  return slotStack.length === 0 ? null : slotStack[slotStack.length - 1].node
}

/**
 * Native tag of the newest mounted target in one chain slot.
 * @param slot - Chain slot to read.
 * @returns The current target view id, or undefined when the slot is empty.
 */
export const useFocusTarget = (slot: FocusTargetSlot): number | undefined => {
  const [stacks] = useAtom(focusTargetStacksAtom)

  return topTarget(stacks, slot)
}

/**
 * Mounted native view of the newest target in one chain slot, for moving D-pad
 * focus programmatically (fields without native `nextFocus*` routes).
 * @param slot - Chain slot to read.
 * @returns The current target node, or null when the slot is empty.
 */
export const useFocusTargetNode = (slot: FocusTargetSlot): null | ViewInstance => {
  const [stacks] = useAtom(focusTargetStacksAtom)

  return topNode(stacks, slot)
}

/**
 * Native tag the page's header/tab-bar controls and action row hand focus to:
 * the page search field when it participates in the vertical chain, otherwise
 * the action row, otherwise the page list container itself.
 */
export const usePageDownFocusTarget = (): number | undefined => {
  const [stacks] = useAtom(focusTargetStacksAtom)

  return (
    topTarget(stacks, 'pageSearch') ??
    topTarget(stacks, 'pageAction') ??
    topTarget(stacks, 'pageList')
  )
}
