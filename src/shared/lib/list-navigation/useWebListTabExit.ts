import { useCallback } from 'react'
import { findAdjacentTabbableOutside } from '../tab-cycle/webTabCycle.adjacent'
import { focusDomNode, readAppRoot } from '../tab-cycle/webTabCycle.dom'
import { focusCycleExitFromList } from '../tab-cycle/webTabCycle.steps'

interface ContainerNodeRef {
  current: unknown
}

/**
 * Web Tab exit of a roving list: moves DOM focus to the cycle stop right after
 * or before the list (falling back to the adjacent tabbable for lists outside
 * the page cycle) so the remaining rows are skipped in one press.
 * @param containerNodeRef - Ref holding the list wrapper DOM node.
 * @returns Callback taking the shift intent, true when focus moved.
 */
export const useWebListTabExit = (
  containerNodeRef: ContainerNodeRef,
): ((shiftKey: boolean) => boolean) =>
  useCallback(
    (shiftKey: boolean): boolean => {
      const root = readAppRoot()
      if (focusCycleExitFromList(root, containerNodeRef.current, shiftKey)) return true

      const target = findAdjacentTabbableOutside(
        root,
        containerNodeRef.current,
        shiftKey ? 'previous' : 'next',
      )

      return focusDomNode(target)
    },
    [containerNodeRef],
  )
