import { useCallback, useEffect, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import {
  type ArrowGroupOrientation,
  getArrowStep,
  isArrowGroupKeyEvent,
  isModifiedArrowKey,
} from './arrowGroup.lib'
import { type ArrowHintGroup, syncArrowHintGroup } from './arrowHint'
import { handleGroupArrow, handleGroupTab } from './domArrowGroup.lib'
import { createDomArrowGroupState, type DomArrowGroupState } from './domArrowGroupMemory.lib'
import { armDomArrowGroupTabStops, disarmDomArrowGroupTabStops } from './domArrowGroupTabStops'
import { DEFAULT_DOM_FOCUSABLE_SELECTOR, queryDomNodes } from './domQuery'

/**
 * Container-level arrow roving driven by a DOM query (browser menus, tab
 * bars, the mini-player pill): arrows move real focus between the container's
 * focusable members, clamping at both ends; Tab stays with the browser.
 *
 * The container itself is the group's single tab stop: every member is armed
 * as `tabIndex=-1` immediately on mount (and after any subtree change), so a
 * native Tab lands the container once. Tab on the focused container enters its
 * remembered (else first) member; plain Tab from a member leaves the group to
 * the page cycle, and Shift+Tab from a member returns to the container. When
 * the container itself holds focus, an arrow key moves focus into the first
 * member.
 * @param options - Group configuration.
 * @param options.containerTabStop - Whether the container is the single tab stop;
 *   false makes the host non-tabbable and roves one member tab stop instead.
 * @param options.disarmed - Whether the group is inert (covered): the container
 *   and every member leave the tab order and key events are ignored.
 * @param options.hintGroup - Marks the container for the per-element arrow hint chip.
 * @param options.isSuspended - Whether another surface owns the arrow keys.
 * @param options.onShiftTabFromContainer - Optional backward exit when Shift+Tab lands on the container itself (and, in roving-member mode, on any member).
 * @param options.orientation - Axis whose arrows navigate the group.
 * @param options.selector - CSS selector of the group's focusable members.
 * @returns Container ref and keydown props to spread on the container host.
 */
export const useDomArrowGroup = ({
  containerTabStop = true,
  disarmed = false,
  hintGroup,
  isSuspended = false,
  onShiftTabFromContainer,
  orientation,
  selector = DEFAULT_DOM_FOCUSABLE_SELECTOR,
}: {
  /** Whether the container is the group's single tab stop (false = roving members). */
  containerTabStop?: boolean
  /** Whether the group is inert and must leave the tab order entirely. */
  disarmed?: boolean
  /** Marks the container for the per-element arrow hint chip. */
  hintGroup?: ArrowHintGroup
  isSuspended?: boolean
  /** Optional backward exit when Shift+Tab lands on the container itself. */
  onShiftTabFromContainer?: () => boolean
  orientation: ArrowGroupOrientation
  selector?: string
}) => {
  const containerRef = useRef<null | ViewInstance>(null)
  const stateRef = useRef<DomArrowGroupState>(createDomArrowGroupState(containerTabStop))

  const armTabStops = useCallback(() => {
    stateRef.current.containerTabStop = containerTabStop
    const nodes = queryDomNodes(containerRef.current, selector)
    if (disarmed) {
      disarmDomArrowGroupTabStops(containerRef.current, nodes)

      return
    }
    armDomArrowGroupTabStops(containerRef.current, nodes, stateRef.current)
  }, [containerTabStop, disarmed, selector])

  // Runs after every render and re-arms on DOM mutations: a native Tab must land
  // only the container even before the first arrow key was ever pressed.
  useEffect(() => {
    syncArrowHintGroup(containerRef.current, hintGroup ?? null)
    armTabStops()
    const container = containerRef.current
    if (typeof MutationObserver !== 'function' || typeof Node === 'undefined') return
    if (!(container instanceof Node)) return
    const observer = new MutationObserver(armTabStops)
    observer.observe(container, {
      attributeFilter: ['tabindex'],
      attributes: true,
      childList: true,
      subtree: true,
    })

    return () => observer.disconnect()
  })

  const handleKeyDown = useCallback(
    (event: unknown) => {
      if (isSuspended || disarmed) return
      if (!isArrowGroupKeyEvent(event)) return
      if (isModifiedArrowKey(event)) return
      const container = containerRef.current
      const nodes = queryDomNodes(container, selector)
      if (event.key === 'Tab') {
        handleGroupTab(container, nodes, event, stateRef.current, onShiftTabFromContainer)

        return
      }
      const step = getArrowStep(event.key, orientation)
      if (step === null) return
      handleGroupArrow(container, nodes, event, step, stateRef.current)
    },
    [disarmed, isSuspended, onShiftTabFromContainer, orientation, selector],
  )

  return { containerProps: { onKeyDown: handleKeyDown }, containerRef }
}
