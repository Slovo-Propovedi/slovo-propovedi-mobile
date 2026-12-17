import { useCallback } from 'react'
import { findAdjacentTabbableOutside } from '../tab-cycle/webTabCycle.adjacent'
import { focusDomNode, readAppRoot } from '../tab-cycle/webTabCycle.dom'

interface ContainerNodeRef {
  current: unknown
}

/**
 * Web Tab exit of a roving list: moves DOM focus to the tabbable right after
 * or before the list container so the remaining rows are skipped in one press.
 * @param containerNodeRef - Ref holding the list wrapper DOM node.
 * @returns Callback taking the shift intent, true when focus moved.
 */
export const useWebListTabExit = (
  containerNodeRef: ContainerNodeRef,
): ((shiftKey: boolean) => boolean) =>
  useCallback(
    (shiftKey: boolean): boolean => {
      const target = findAdjacentTabbableOutside(
        readAppRoot(),
        containerNodeRef.current,
        shiftKey ? 'previous' : 'next',
      )

      return focusDomNode(target)
    },
    [containerNodeRef],
  )
