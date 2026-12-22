import { useAction, useAtom } from '@reatom/npm-react'
import { useCallback, useEffect, useState } from 'react'
import { useNativeFocusTags } from 'shared/lib/list-focus-rows'
import { createListFocusModel } from 'shared/lib/list-navigation'
import { type DpadFocusTarget, isDpadNavigationPlatform } from 'shared/lib/tv'
import { buildMiniPillElementTarget, NON_TOUCH_PILL_HOST_TARGET } from './miniPillElementTarget'
import { useMiniPillHostTarget } from './useMiniPillHostTarget'
import { useMiniPillKeyEvents } from './useMiniPillKeyEvents'
import { useMiniPillElementRefs, useMiniPillFocusRequests } from './useMiniPillWiring'

const NOOP_REF = () => undefined

/**
 * Native D-pad gate of the collapsed mini pill. On touch platforms the pill
 * host is the entry target: Down/OK enters the horizontal roving over its
 * controls, Left/Right walk the clamped nextFocus chain, and Up exits back to
 * the host. On non-touch platforms (TV) the island is not focusable at all:
 * its buttons are directly focusable, the chain slot points at the first
 * button, and Up leaves the pill for the page above it. Inert off the D-pad
 * platforms.
 * @param params - Gate configuration.
 * @param params.elementCount - Roving control count of the active pill layout.
 * @param params.enabled - Whether the gate may activate on this platform.
 * @param params.isNonTouch - Whether the platform has no touch-primary input.
 * @returns Host focus props, the pill node ref and the per-control target factory.
 */
export const useMiniPillDpadGate = ({
  elementCount,
  enabled,
  isNonTouch = false,
}: {
  elementCount: number
  enabled: boolean
  isNonTouch?: boolean
}) => {
  const gateActive = enabled && isDpadNavigationPlatform()
  const touchGateActive = gateActive && !isNonTouch
  // One model per mounted pill: a wide/compact flip only changes the count.
  const [model] = useState(() => createListFocusModel(elementCount))
  const setElementCount = useAction(model.setElementCount)
  const [isEntered] = useAtom(model.enteredAtom)
  const [hasBeenEntered] = useAtom(model.hasBeenEnteredAtom)
  const [focusRequest] = useAtom(model.focusRequestAtom)
  const [containerFocusRequest] = useAtom(model.containerFocusRequestAtom)
  const enter = useAction(model.enter)
  const exit = useAction(model.exit)
  const setContainerFocused = useAction(model.setContainerFocused)
  const trackFocusedOrdinal = useAction(model.trackFocusedOrdinal)
  useEffect(() => {
    setElementCount(elementCount)
  }, [elementCount, setElementCount])

  const {
    consumeLandingRelease,
    hostFocusedRef,
    hostNodeRef,
    hostTag,
    hostTarget,
    registerHostTarget,
    upTarget,
  } = useMiniPillHostTarget({
    gateActive: touchGateActive,
    hasBeenEntered,
    isEntered,
    setContainerFocused,
  })
  const { tags, trackNode } = useNativeFocusTags(gateActive)
  const { getElementRef, nodesRef } = useMiniPillElementRefs({
    isNonTouch,
    registerHostTarget,
    trackNode,
  })

  useMiniPillKeyEvents({
    consumeLandingRelease,
    enter,
    exit,
    gateActive: touchGateActive,
    hostFocusedRef,
    isEntered,
    setContainerFocused,
  })
  useMiniPillFocusRequests({ containerFocusRequest, focusRequest, hostNodeRef, nodesRef })

  const getElementTarget = useCallback(
    (index: number): DpadFocusTarget | undefined =>
      buildMiniPillElementTarget({
        elementCount,
        focusRequest,
        gateActive,
        getElementRef,
        hostTag,
        index,
        isEntered,
        isNonTouch,
        tags,
        trackFocusedOrdinal,
        upTarget,
      }),
    [
      elementCount,
      focusRequest,
      gateActive,
      getElementRef,
      hostTag,
      isEntered,
      isNonTouch,
      tags,
      trackFocusedOrdinal,
      upTarget,
    ],
  )

  return {
    getElementTarget,
    hostRef: isNonTouch ? NOOP_REF : registerHostTarget,
    hostTarget: isNonTouch ? NON_TOUCH_PILL_HOST_TARGET : hostTarget,
  }
}
