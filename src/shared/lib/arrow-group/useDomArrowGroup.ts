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
import { isExposedArrowMember, orderArrowMembers } from './domArrowGroupMembers'
import { createDomArrowGroupState, type DomArrowGroupState } from './domArrowGroupMemory.lib'
import { armDomArrowGroupTabStops, disarmDomArrowGroupTabStops } from './domArrowGroupTabStops'
import { DEFAULT_DOM_FOCUSABLE_SELECTOR, queryDomNodes } from './domQuery'
import { observeArrowGroupTargets } from './observeArrowGroupTargets'
import { useArrowGroupDocumentKeys } from './useArrowGroupDocumentKeys'

interface MemberRootRef {
  current: unknown
}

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
 * @param options.memberRootRef - Ref to a sibling DOM subtree whose members join the group, such as the persistent transport layer.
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
  memberRootRef,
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
  /** Sibling DOM subtree whose focusable members join the group (ignored when disarmed). */
  memberRootRef?: MemberRootRef
  /** Optional backward exit when Shift+Tab lands on the container itself. */
  onShiftTabFromContainer?: () => boolean
  orientation: ArrowGroupOrientation
  selector?: string
}) => {
  const containerRef = useRef<null | ViewInstance>(null)
  const stateRef = useRef<DomArrowGroupState>(createDomArrowGroupState(containerTabStop))

  const queryMembers = useCallback(() => {
    const roots: unknown[] = [containerRef.current]
    const memberRoot = memberRootRef?.current
    if (!disarmed && memberRoot != null && memberRoot !== containerRef.current)
      roots.push(memberRoot)
    const nodes = roots.flatMap(root => queryDomNodes(root, selector))

    return orderArrowMembers(nodes.filter(isExposedArrowMember))
  }, [disarmed, memberRootRef, selector])

  const armTabStops = useCallback(() => {
    stateRef.current.containerTabStop = containerTabStop
    const nodes = queryMembers()
    if (disarmed) {
      disarmDomArrowGroupTabStops(containerRef.current, nodes)

      return
    }
    armDomArrowGroupTabStops(containerRef.current, nodes, stateRef.current)
  }, [containerTabStop, disarmed, queryMembers])

  // Runs after every render and re-arms on DOM mutations: a native Tab must land
  // only the container even before the first arrow key was ever pressed.
  useEffect(() => {
    syncArrowHintGroup(containerRef.current, hintGroup ?? null)
    armTabStops()
    const memberRoot = disarmed ? null : (memberRootRef?.current ?? null)

    return observeArrowGroupTargets([containerRef.current, memberRoot], armTabStops)
  })

  const handleKeyDown = useCallback(
    (event: unknown) => {
      if (isSuspended || disarmed) return
      if (!isArrowGroupKeyEvent(event)) return
      if (isModifiedArrowKey(event)) return
      const container = containerRef.current
      const nodes = queryMembers()
      if (event.key === 'Tab') {
        handleGroupTab(container, nodes, event, stateRef.current, onShiftTabFromContainer)

        return
      }
      const step = getArrowStep(event.key, orientation)
      if (step === null) return
      handleGroupArrow(container, nodes, event, step, stateRef.current)
    },
    [disarmed, isSuspended, onShiftTabFromContainer, orientation, queryMembers],
  )
  useArrowGroupDocumentKeys(handleKeyDown)

  return { containerProps: { onKeyDown: handleKeyDown }, containerRef }
}
