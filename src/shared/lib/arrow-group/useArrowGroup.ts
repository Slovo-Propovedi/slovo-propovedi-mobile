import { useCallback, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { useNativeFocusTags } from '../list-focus-rows/useNativeFocusTags'
import { isDpadNavigationPlatform } from '../tv/isDpadNavigationPlatform'
import {
  type ArrowGroupOrientation,
  getArrowStep,
  isArrowGroupKeyEvent,
  isModifiedArrowKey,
  matchesArrowGroupNode,
  stepArrowGroupNodes,
} from './arrowGroup.lib'

export interface ArrowItemDpadRoutes {
  nextFocusLeft?: number
  nextFocusRight?: number
}

/**
 * Shared roving arrow group: registered member refs, container-level keydown
 * moves real focus between members, wrapping at both ends. On native D-pad
 * platforms the members expose explicit nextFocusLeft/Right routes that wrap
 * to the opposite end when its tag is mounted, and fall back to the member's
 * own tag when the opposite end is not mounted. Tab is deliberately untouched
 * so the browser exits the group normally.
 * @param options - Group configuration.
 * @param options.isSuspended - Another surface owns the arrows right now.
 * @param options.itemCount - Number of registered members (indices 0..count-1).
 * @param options.orientation - Axis whose arrows navigate the group.
 * @returns Container key handler, stable per-member ref getters and native routes.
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
  const nodesRef = useRef(new Map<number, null | ViewInstance>())
  const refsRef = useRef(new Map<number, (instance: null | ViewInstance) => void>())
  const { tags, trackNode } = useNativeFocusTags(isDpadNavigationPlatform())

  const getItemRef = useCallback(
    (index: number) => {
      const cached = refsRef.current.get(index)
      if (cached !== undefined) return cached

      const register = (instance: null | ViewInstance) => {
        if (instance === null || instance === undefined) nodesRef.current.delete(index)
        else nodesRef.current.set(index, instance)
        trackNode(index, instance)
      }
      refsRef.current.set(index, register)

      return register
    },
    [trackNode],
  )

  const getItemDpadFocus = useCallback(
    (index: number): ArrowItemDpadRoutes => {
      const selfTag = tags.get(index)
      const leftIndex = index === 0 ? itemCount - 1 : index - 1
      const rightIndex = index === itemCount - 1 ? 0 : index + 1

      return {
        nextFocusLeft: tags.get(leftIndex) ?? selfTag,
        nextFocusRight: tags.get(rightIndex) ?? selfTag,
      }
    },
    [itemCount, tags],
  )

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

  return { containerProps: { onKeyDown: handleKeyDown }, getItemDpadFocus, getItemRef }
}
