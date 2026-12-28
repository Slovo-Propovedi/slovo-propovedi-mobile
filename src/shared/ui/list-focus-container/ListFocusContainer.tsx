import { type ReactNode, type RefObject, useMemo } from 'react'
import {
  findNodeHandle,
  type FocusEvent,
  Platform,
  type StyleProp,
  View,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import { isOwnFocusEvent } from '../../lib/focus-visibility/focusEventTarget'
import { type ListFocusContainerBindings } from '../../lib/list-focus-rows/dpadFocusBindings'
import { FocusRing } from '../focus-ring/FocusRing'
import { ListFocusTargetProvider } from './listFocusTarget'
import { type ListFocusViewport, ListFocusViewportProvider } from './listFocusViewport'
import { useListFocusContainerFocusEffects } from './useListFocusContainerFocusEffects'
import { useListFocusContainerTarget } from './useListFocusContainerTarget'

const CONTAINER_RING_RADIUS = 0

const createOwnViewFocusHandler =
  (nodeRef: RefObject<null | ViewInstance>, handler?: (event: FocusEvent) => void) =>
  (event: FocusEvent) => {
    const ownViewId = nodeRef.current === null ? null : (findNodeHandle(nodeRef.current) ?? null)
    if (!isOwnFocusEvent(event, ownViewId)) return
    handler?.(event)
  }

/**
 * Wrapper of a keyboard/TV focus list: a plain View on web/iOS, the native
 * D-pad entry target on Android gates (OK/Enter enters, inert afterwards).
 * @param props - Layout, children and the list bindings.
 * @param props.ariaHidden - Marks the list subtree hidden from the tab cycle.
 * @param props.bindings - Container props of `useListFocusRows`.
 * @param props.children - The wrapped list.
 * @param props.collapsable - View-flattening opt-out (GestureDetector injects false).
 * @param props.onRestoreFocus - Restore target override after Back exit.
 * @param props.registerSheetListTarget - Publishes the tag in the sheet slot.
 * @param props.requestFocus - Requests native focus once mounted.
 * @param props.style - Layout style of both container shapes.
 * @param props.viewport - Measured list viewport for ring and chip.
 */
export const ListFocusContainer = ({
  ariaHidden = undefined,
  bindings,
  children,
  collapsable = undefined,
  onRestoreFocus,
  registerSheetListTarget = false,
  requestFocus = false,
  style,
  viewport = null,
}: {
  ariaHidden?: boolean
  bindings: ListFocusContainerBindings
  children: ReactNode
  collapsable?: boolean
  onRestoreFocus?: () => void
  registerSheetListTarget?: boolean
  requestFocus?: boolean
  style?: StyleProp<ViewStyle>
  viewport?: ListFocusViewport | null
}) => {
  const { keyTarget, onKeyDown, ref } = bindings
  const { focusTargetId, nodeRef, setNativeRef } =
    useListFocusContainerTarget(registerSheetListTarget)
  useListFocusContainerFocusEffects({
    focusRestoreRequest: keyTarget?.focusRestoreRequest === true,
    nodeRef,
    onRestoreFocus,
    requestFocus,
  })
  const focusHandlers = useMemo(
    () => ({
      onBlur: createOwnViewFocusHandler(nodeRef, keyTarget?.onBlur),
      onFocus: createOwnViewFocusHandler(nodeRef, keyTarget?.onFocus),
    }),
    [keyTarget?.onBlur, keyTarget?.onFocus, nodeRef],
  )

  // No key target: web and iOS keep the exact pre-extension layout node.
  if (keyTarget === undefined)
    return (
      <ListFocusViewportProvider value={viewport}>
        <View
          ref={ref}
          style={style}
          onKeyDown={onKeyDown}
          aria-hidden={ariaHidden}
          collapsable={collapsable}
          accessibilityRole={Platform.OS === 'web' ? 'list' : undefined}
        >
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
          aria-hidden={ariaHidden}
          collapsable={collapsable}
          onBlur={focusHandlers.onBlur}
          onFocus={focusHandlers.onFocus}
          // The entry state owns focusability; OK/Enter enters via the fork's
          // remote press events (a Pressable would steal touches from the list).
          focusable={keyTarget.focusable}
          onPressIn={keyTarget.onPressIn}
          onPressOut={keyTarget.onPressOut}
          nextFocusUp={keyTarget.nextFocusUp}
          nextFocusDown={keyTarget.nextFocusDown}
          nextFocusLeft={keyTarget.nextFocusLeft}
          nextFocusRight={keyTarget.nextFocusRight}
          accessibilityRole={Platform.OS === 'web' ? 'list' : undefined}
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
