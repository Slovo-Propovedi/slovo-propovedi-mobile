import { useCallback, useRef } from 'react'
import {
  type ArrowGroupOrientation,
  getArrowStep,
  isArrowGroupKeyEvent,
  isModifiedArrowKey,
  matchesArrowGroupNode,
  stepArrowGroupNodes,
} from './arrowGroup.lib'

/**
 * Shared roving arrow group: registered member refs, container-level keydown
 * moves real DOM focus between members, clamping at both ends without wrapping.
 * Tab is deliberately untouched so the browser exits the group normally.
 * @param options - Group configuration.
 * @param options.isSuspended - Another surface owns the arrows right now.
 * @param options.itemCount - Number of registered members (indices 0..count-1).
 * @param options.orientation - Axis whose arrows navigate the group.
 * @returns Container key handler and stable per-member ref getters.
 */
export const useArrowGroup = ({
  isSuspended = false,
  itemCount,
  orientation,
}: {
  isSuspended?: boolean
  itemCount: number
  orientation: ArrowGroupOrientation
}) => {
  const nodesRef = useRef(new Map<number, unknown>())
  const refsRef = useRef(new Map<number, (instance: unknown) => void>())

  const getItemRef = useCallback((index: number) => {
    const cached = refsRef.current.get(index)
    if (cached !== undefined) return cached

    const register = (instance: unknown) => {
      if (instance === null || instance === undefined) nodesRef.current.delete(index)
      else nodesRef.current.set(index, instance)
    }
    refsRef.current.set(index, register)

    return register
  }, [])

  const handleKeyDown = useCallback(
    (event: unknown) => {
      if (isSuspended) return
      if (!isArrowGroupKeyEvent(event)) return
      if (isModifiedArrowKey(event)) return
      const step = getArrowStep(event.key, orientation)
      if (step === null) return

      let currentIndex = -1
      for (const [index, node] of nodesRef.current) {
        if (!matchesArrowGroupNode(node, event.target)) continue
        currentIndex = index
        break
      }
      if (currentIndex < 0) return
      const nodes = Array.from({ length: itemCount }, (_, index) => nodesRef.current.get(index))
      stepArrowGroupNodes(nodes, currentIndex, step, event)
    },
    [isSuspended, itemCount, orientation],
  )

  return { containerProps: { onKeyDown: handleKeyDown }, getItemRef }
}
