import { useCallback, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import {
  type ArrowGroupOrientation,
  getArrowStep,
  isArrowGroupKeyEvent,
  isModifiedArrowKey,
  matchesArrowGroupNode,
  stepArrowGroupNodes,
} from './arrowGroup.lib'
import { DEFAULT_DOM_FOCUSABLE_SELECTOR, queryDomNodes } from './domQuery'

/**
 * Container-level arrow roving driven by a DOM query (browser menus, tab
 * bars, the mini-player pill): arrows move real focus between the container's
 * focusable members, clamping at both ends; Tab stays with the browser.
 * @param options - Group configuration.
 * @param options.isSuspended - Another surface owns the arrows right now.
 * @param options.orientation - Axis whose arrows navigate the group.
 * @param options.selector - CSS selector of the group's focusable members.
 * @returns Container ref and keydown props to spread on the container host.
 */
export const useDomArrowGroup = ({
  isSuspended = false,
  orientation,
  selector = DEFAULT_DOM_FOCUSABLE_SELECTOR,
}: {
  isSuspended?: boolean
  orientation: ArrowGroupOrientation
  selector?: string
}) => {
  const containerRef = useRef<null | ViewInstance>(null)

  const handleKeyDown = useCallback(
    (event: unknown) => {
      if (isSuspended) return
      if (!isArrowGroupKeyEvent(event)) return
      if (isModifiedArrowKey(event)) return
      const step = getArrowStep(event.key, orientation)
      if (step === null) return
      const nodes = queryDomNodes(containerRef.current, selector)
      if (nodes.length === 0) return
      const currentIndex = nodes.findIndex(node => matchesArrowGroupNode(node, event.target))
      if (currentIndex < 0) return
      stepArrowGroupNodes(nodes, currentIndex, step, event)
    },
    [isSuspended, orientation, selector],
  )

  return { containerProps: { onKeyDown: handleKeyDown }, containerRef }
}
