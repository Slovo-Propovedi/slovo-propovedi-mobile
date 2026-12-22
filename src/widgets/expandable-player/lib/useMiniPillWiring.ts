import { useCallback, useEffect } from 'react'
import { type ViewInstance } from 'react-native'
import { useListElementRefs } from 'shared/lib/list-focus-rows'
import { requestNativeFocus } from 'shared/lib/tv'
import { bindMiniPillElementNode } from './miniPillElementTarget'

/**
 * Element refs of the pill's roving buttons. On non-touch platforms the first
 * button also registers into the `miniPill` chain slot (the island is not a
 * focus target there).
 * @param input - Gate callbacks and the platform mode.
 * @param input.isNonTouch - Whether the platform has no touch-primary input.
 * @param input.registerHostTarget - Chain slot registration for the first button.
 * @param input.trackNode - Native focus tag tracker.
 * @returns The per-element ref factory and mounted-node map.
 */
export const useMiniPillElementRefs = ({
  isNonTouch,
  registerHostTarget,
  trackNode,
}: {
  isNonTouch: boolean
  registerHostTarget: (node: null | ViewInstance) => void
  trackNode: (elementIndex: number, node: null | ViewInstance) => void
}) => {
  const handleElementNode = useCallback(
    (elementIndex: number, node: null | ViewInstance) =>
      bindMiniPillElementNode({ elementIndex, isNonTouch, node, registerHostTarget, trackNode }),
    [isNonTouch, registerHostTarget, trackNode],
  )

  return useListElementRefs(handleElementNode)
}

/**
 * Applies the model's one-shot native focus requests: entering the pill and
 * returning to the host after Back exit.
 * @param input - Request atoms and mounted node refs.
 * @param input.containerFocusRequest - Host-return request flag.
 * @param input.focusRequest - Entered control index request, if any.
 * @param input.hostNodeRef - Mounted pill host node ref.
 * @param input.hostNodeRef.current - Current mounted host node, if any.
 * @param input.nodesRef - Mounted roving-button node map.
 * @param input.nodesRef.current - Current mounted button node map.
 */
export const useMiniPillFocusRequests = ({
  containerFocusRequest,
  focusRequest,
  hostNodeRef,
  nodesRef,
}: {
  containerFocusRequest: boolean
  focusRequest: null | number
  hostNodeRef: { current: null | ViewInstance }
  nodesRef: { current: Map<number, null | ViewInstance> }
}): void => {
  useEffect(() => {
    if (focusRequest === null) return
    requestNativeFocus(nodesRef.current.get(focusRequest))
  }, [focusRequest, nodesRef])

  useEffect(() => {
    if (!containerFocusRequest) return
    requestNativeFocus(hostNodeRef.current)
  }, [containerFocusRequest, hostNodeRef])
}
