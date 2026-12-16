import { useAction, useAtom } from '@reatom/npm-react'
import { useCallback, useEffect, useState } from 'react'
import { type FocusEvent } from 'react-native'
import { useListElementRefs, useNativeFocusTags } from 'shared/lib/list-focus-rows'
import { createListFocusModel } from 'shared/lib/list-navigation'
import { type DpadFocusTarget, isDpadNavigationPlatform, requestNativeFocus } from 'shared/lib/tv'
import { useMiniPillHostTarget } from './useMiniPillHostTarget'
import { useMiniPillKeyEvents } from './useMiniPillKeyEvents'

/**
 * Native D-pad gate of the collapsed mini pill: the pill host is the entry
 * target, Down/OK enters the horizontal roving over its controls, Left/Right
 * walk the clamped nextFocus chain, and Up exits back to the host. The host
 * stays focusable while children are open so the native Up route lands on it in
 * one hop. Inert off the D-pad platforms.
 * @param params - Gate configuration.
 * @param params.elementCount - Roving control count of the active pill layout.
 * @param params.enabled - Whether the gate may activate on this platform.
 * @returns Host focus props, the pill node ref and the per-control target factory.
 */
export const useMiniPillDpadGate = ({
  elementCount,
  enabled,
}: {
  elementCount: number
  enabled: boolean
}) => {
  const gateActive = enabled && isDpadNavigationPlatform()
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
  } = useMiniPillHostTarget({ gateActive, hasBeenEntered, isEntered, setContainerFocused })
  const { tags, trackNode } = useNativeFocusTags(gateActive)
  const { getElementRef, nodesRef } = useListElementRefs(trackNode)

  useMiniPillKeyEvents({
    consumeLandingRelease,
    enter,
    exit,
    gateActive,
    hostFocusedRef,
    isEntered,
    setContainerFocused,
  })

  useEffect(() => {
    if (focusRequest === null) return
    requestNativeFocus(nodesRef.current.get(focusRequest))
  }, [focusRequest, nodesRef])

  useEffect(() => {
    if (!containerFocusRequest) return
    requestNativeFocus(hostNodeRef.current)
  }, [containerFocusRequest, hostNodeRef])

  const getElementTarget = useCallback(
    (index: number): DpadFocusTarget | undefined => {
      if (!gateActive) return undefined

      return {
        focusable: isEntered,
        hasTVPreferredFocus: focusRequest === index,
        nextFocusDown: tags.get(index),
        nextFocusLeft: tags.get(Math.max(0, index - 1)),
        nextFocusRight: tags.get(Math.min(elementCount - 1, index + 1)),
        nextFocusUp: hostTag,
        onFocus: (event: FocusEvent) => {
          event?.stopPropagation?.()
          trackFocusedOrdinal(index)
        },
        ref: getElementRef(index),
      }
    },
    [
      elementCount,
      focusRequest,
      gateActive,
      getElementRef,
      hostTag,
      isEntered,
      tags,
      trackFocusedOrdinal,
    ],
  )

  return { getElementTarget, hostRef: registerHostTarget, hostTarget }
}
