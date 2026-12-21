import { type ReactNode, useCallback } from 'react'
import { findNodeHandle, type FocusEvent, type StyleProp, View, type ViewStyle } from 'react-native'
import { isOwnFocusEvent } from '../../lib/focus-visibility/focusEventTarget'
import { type ListFocusContainerBindings } from '../../lib/list-focus-rows/dpadFocusBindings'
import { FocusRing } from '../focus-ring/FocusRing'
import { ListFocusTargetProvider } from './listFocusTarget'
import { type ListFocusViewport, ListFocusViewportProvider } from './listFocusViewport'
import { useListFocusContainerFocusEffects } from './useListFocusContainerFocusEffects'
import { useListFocusContainerTarget } from './useListFocusContainerTarget'

const CONTAINER_RING_RADIUS = 0

/**
 * Wrapper of a keyboard/TV focus list. It is a plain layout `View` on web and
 * iOS; on an Android D-pad platform (TV, or a phone/tablet with a hardware
 * keyboard) that opted into the native gate it is the list's entry target —
 * focusable and activated by OK/Enter until the list is entered, inert
 * afterwards. It never claims touch: a swipe or tap over the list area stays
 * with the scroll view and its children, and only a key press enters the list.
 * Native focus events bubble from descendants, so the wrapper only accepts the
 * events whose target is its own native view (an unrelated header control
 * inside the list subtree must not make the wrapper look focused).
 * @param props - Layout, children and the bindings built by the list hook.
 * @param props.ariaHidden - Marks the whole list subtree hidden from the tab cycle.
 * @param props.bindings - Container props of `useListFocusRows`.
 * @param props.children - The list the container wraps.
 * @param props.onRestoreFocus - Override restore target after Back exit.
 * @param props.registerSheetListTarget - Publishes the container tag in the sheet chain slot.
 * @param props.requestFocus - Requests native focus on the container once mounted.
 * @param props.style - Layout style shared by both container shapes.
 * @param props.viewport - Measured inner list viewport the ring and chip anchor to.
 */
export const ListFocusContainer = ({
  ariaHidden = undefined,
  bindings,
  children,
  onRestoreFocus,
  registerSheetListTarget = false,
  requestFocus = false,
  style,
  viewport = null,
}: {
  ariaHidden?: boolean
  bindings: ListFocusContainerBindings
  children: ReactNode
  onRestoreFocus?: () => void
  registerSheetListTarget?: boolean
  requestFocus?: boolean
  style?: StyleProp<ViewStyle>
  viewport?: ListFocusViewport | null
}) => {
  const { keyTarget, onKeyDown, ref } = bindings
  const { focusTargetId, nodeRef, setNativeRef } =
    useListFocusContainerTarget(registerSheetListTarget)
  const isFocusRestoreRequested = keyTarget?.focusRestoreRequest === true
  useListFocusContainerFocusEffects({
    focusRestoreRequest: isFocusRestoreRequested,
    nodeRef,
    onRestoreFocus,
    requestFocus,
  })

  const handleFocus = useCallback(
    (event: FocusEvent) => {
      const ownViewId = nodeRef.current === null ? null : (findNodeHandle(nodeRef.current) ?? null)
      if (!isOwnFocusEvent(event, ownViewId)) return

      keyTarget?.onFocus(event)
    },
    [keyTarget, nodeRef],
  )

  const handleBlur = useCallback(
    (event: FocusEvent) => {
      const ownViewId = nodeRef.current === null ? null : (findNodeHandle(nodeRef.current) ?? null)
      if (!isOwnFocusEvent(event, ownViewId)) return

      keyTarget?.onBlur(event)
    },
    [keyTarget, nodeRef],
  )

  // No key target: web and iOS keep the exact pre-extension layout node.
  if (keyTarget === undefined)
    return (
      <ListFocusViewportProvider value={viewport}>
        <View ref={ref} style={style} onKeyDown={onKeyDown} aria-hidden={ariaHidden}>
          {children}
        </View>
      </ListFocusViewportProvider>
    )

  return (
    <ListFocusViewportProvider value={viewport}>
      <ListFocusTargetProvider value={focusTargetId}>
        <View
          style={style}
          ref={setNativeRef}
          onBlur={handleBlur}
          onFocus={handleFocus}
          aria-hidden={ariaHidden}
          // The entry state owns focusability, so the native focus engine can land
          // on the container only while the list is closed and leaves it once the
          // rows open.
          focusable={keyTarget.focusable}
          // The fork dispatches these remote press events on OK/Enter of the
          // focused view. A `Pressable` here would claim touch responsiveness, and
          // the native JS responder intercepts the child ScrollView and turns any
          // swipe that starts on the list into a press, so the container stays a
          // plain `View` that no finger can activate.
          onPressIn={keyTarget.onPressIn}
          onPressOut={keyTarget.onPressOut}
          nextFocusUp={keyTarget.nextFocusUp}
          nextFocusDown={keyTarget.nextFocusDown}
          nextFocusLeft={keyTarget.nextFocusLeft}
          nextFocusRight={keyTarget.nextFocusRight}
          // A custom exit restore (e.g. back to the inline queue's toggle)
          // owns focus; the declarative preferred focus must not fight it.
          hasTVPreferredFocus={onRestoreFocus === undefined && keyTarget.hasTVPreferredFocus}
        >
          {children}
          {keyTarget.showFocusRing ? (
            <FocusRing frame={viewport ?? undefined} radius={CONTAINER_RING_RADIUS} />
          ) : null}
        </View>
      </ListFocusTargetProvider>
    </ListFocusViewportProvider>
  )
}
