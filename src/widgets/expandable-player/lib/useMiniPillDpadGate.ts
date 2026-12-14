import { useAction, useAtom } from '@reatom/npm-react'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { type FocusEvent, type ViewInstance } from 'react-native'
import { useListElementRefs, useNativeFocusTags } from 'shared/lib/list-focus-rows'
import { createListFocusModel } from 'shared/lib/list-navigation'
import {
  type DpadFocusTarget,
  isDpadNavigationPlatform,
  requestNativeFocus,
  useTVKeyEvents,
} from 'shared/lib/tv'

const KEY_ACTION_UP = 1
const ENTER_EVENTS = new Set(['down', 'longDown'])
const EXIT_EVENTS = new Set(['longUp', 'up'])

/**
 * Native D-pad gate of the collapsed mini pill: the pill host is the single
 * entry target; Down on it enters the horizontal roving over the pill controls,
 * Left/Right walk the explicit nextFocus chain (clamped at both ends), and Up
 * exits back to the pill host. Mirrors the list gate: the same focus model,
 * mounted-tag nextFocus links, native onFocus sync and one-shot requests.
 * Inert off the D-pad platforms so touch, web and iOS keep their behavior.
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
  const hostRef = useRef<null | ViewInstance>(null)
  const { tags, trackNode } = useNativeFocusTags(gateActive)
  const { getElementRef, nodesRef } = useListElementRefs(trackNode)

  useTVKeyEvents(
    useCallback(
      event => {
        if (!gateActive) return
        if (Number(event.eventKeyAction) !== KEY_ACTION_UP) return
        if (!isEntered && isContainerFocused && ENTER_EVENTS.has(event.eventType)) {
          enter(0)
          return
        }
        if (isEntered && EXIT_EVENTS.has(event.eventType)) exit()
      },
      [enter, exit, gateActive, isContainerFocused, isEntered],
    ),
  )

  useEffect(() => {
    if (focusRequest === null) return
    requestNativeFocus(nodesRef.current.get(focusRequest))
  }, [focusRequest, nodesRef])

  useEffect(() => {
    if (!containerFocusRequest) return
    requestNativeFocus(hostRef.current)
  }, [containerFocusRequest])

  const getElementTarget = useCallback(
    (index: number): DpadFocusTarget | undefined => {
      if (!gateActive) return undefined

      const leftIndex = Math.max(0, index - 1)
      const rightIndex = Math.min(elementCount - 1, index + 1)

      return {
        focusable: isEntered,
        hasTVPreferredFocus: focusRequest === index,
        nextFocusLeft: tags.get(leftIndex),
        nextFocusRight: tags.get(rightIndex),
        onFocus: (event: FocusEvent) => {
          event?.stopPropagation?.()
          trackFocusedOrdinal(index)
        },
        ref: getElementRef(index),
      }
    },
    [elementCount, focusRequest, gateActive, getElementRef, isEntered, tags, trackFocusedOrdinal],
  )

  const hostTarget = gateActive
    ? {
        focusable: !isEntered,
        hasTVPreferredFocus: hasBeenEntered && !isEntered,
        onBlur: () => setContainerFocused(false),
        onFocus: () => {
          if (isEntered) return
          setContainerFocused(true)
        },
      }
    : undefined

  return { getElementTarget, hostRef, hostTarget }
}
