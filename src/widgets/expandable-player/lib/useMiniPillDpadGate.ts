import { useAction, useAtom } from '@reatom/npm-react'
import { useCallback, useEffect, useMemo } from 'react'
import { type FocusEvent } from 'react-native'
import { useListElementRefs, useNativeFocusTags } from 'shared/lib/list-focus-rows'
import { createListFocusModel } from 'shared/lib/list-navigation'
import {
  type DpadFocusTarget,
  isDpadNavigationPlatform,
  requestNativeFocus,
  useTVKeyEvents,
} from 'shared/lib/tv'
import { EXIT_EVENTS, isMiniPillEnterEvent, KEY_ACTION_UP } from './miniPillEntry'
import { useMiniPillHostTarget } from './useMiniPillHostTarget'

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
  const model = useMemo(() => createListFocusModel(elementCount), [elementCount])
  const [isEntered] = useAtom(model.enteredAtom)
  const [isContainerFocused] = useAtom(model.containerFocusedAtom)
  const [hasBeenEntered] = useAtom(model.hasBeenEnteredAtom)
  const [focusRequest] = useAtom(model.focusRequestAtom)
  const [containerFocusRequest] = useAtom(model.containerFocusRequestAtom)
  const enter = useAction(model.enter)
  const exit = useAction(model.exit)
  const setContainerFocused = useAction(model.setContainerFocused)
  const trackFocusedOrdinal = useAction(model.trackFocusedOrdinal)
  const { focusedAtRef, hostFocusedRef, hostNodeRef, hostTag, hostTarget, registerHostTarget } =
    useMiniPillHostTarget({ gateActive, hasBeenEntered, isEntered, setContainerFocused })
  const { tags, trackNode } = useNativeFocusTags(gateActive)
  const { getElementRef, nodesRef } = useListElementRefs(trackNode)

  useTVKeyEvents(
    useCallback(
      event => {
        if (!gateActive) return
        if (Number(event.eventKeyAction) !== KEY_ACTION_UP) return
        if (
          !isEntered &&
          isContainerFocused &&
          isMiniPillEnterEvent(event.eventType, focusedAtRef.current, Date.now())
        ) {
          hostFocusedRef.current = false
          enter(0)
          return
        }
        if (isEntered && EXIT_EVENTS.has(event.eventType)) {
          exit()
          // The Up key already moved native focus onto the host before this
          // key-up handler ran; keep the model in sync with that landing.
          if (hostFocusedRef.current) setContainerFocused(true)
        }
      },
      [
        enter,
        exit,
        focusedAtRef,
        gateActive,
        hostFocusedRef,
        isContainerFocused,
        isEntered,
        setContainerFocused,
      ],
    ),
  )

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
