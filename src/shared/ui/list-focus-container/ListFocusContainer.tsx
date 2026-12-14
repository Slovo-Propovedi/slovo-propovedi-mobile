import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import {
  findNodeHandle,
  type StyleProp,
  View,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import { type ListFocusContainerBindings } from '../../lib/list-focus-rows/dpadFocusBindings'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'
import { ListFocusTargetProvider } from './listFocusTarget'

/**
 * Wrapper of a keyboard/TV focus list. It is a plain layout `View` on web and
 * iOS; on an Android D-pad platform (TV, or a phone/tablet with a hardware
 * keyboard) that opted into the native gate it is the list's entry target —
 * focusable and activated by OK/Enter until the list is entered, inert
 * afterwards. It never claims touch: a swipe or tap over the list area stays
 * with the scroll view and its children, and only a key press enters the list.
 * @param props - Layout, children and the bindings built by the list hook.
 * @param props.bindings - Container props of `useListFocusRows`.
 * @param props.children - The list the container wraps.
 * @param props.style - Layout style shared by both container shapes.
 */
export const ListFocusContainer = ({
  bindings,
  children,
  style,
}: {
  bindings: ListFocusContainerBindings
  children: ReactNode
  style?: StyleProp<ViewStyle>
}) => {
  const { keyTarget, onKeyDown, ref } = bindings
  const [focusTargetId, setFocusTargetId] = useState<number | undefined>(undefined)
  const nodeRef = useRef<null | ViewInstance>(null)
  const setNativeRef = useCallback((node: null | ViewInstance) => {
    nodeRef.current = node
    const viewId = node === null ? null : findNodeHandle(node)
    setFocusTargetId(typeof viewId === 'number' ? viewId : undefined)
  }, [])
  const isFocusRestoreRequested = keyTarget?.focusRestoreRequest === true

  // A Back exit demotes rows in the same commit: the container's preferred
  // focus prop races the native focus clearing, so the restore is requested
  // again after the commit lands on the wrapper itself.
  useEffect(() => {
    if (!isFocusRestoreRequested) return

    requestNativeFocus(nodeRef.current)
  }, [isFocusRestoreRequested])

  // No key target: web and iOS keep the exact pre-extension layout node.
  if (keyTarget === undefined)
    return (
      <View ref={ref} style={style} onKeyDown={onKeyDown}>
        {children}
      </View>
    )

  return (
    <ListFocusTargetProvider value={focusTargetId}>
      <View
        style={style}
        ref={setNativeRef}
        onBlur={keyTarget.onBlur}
        onFocus={keyTarget.onFocus}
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
        nextFocusLeft={keyTarget.nextFocusLeft}
        nextFocusRight={keyTarget.nextFocusRight}
        hasTVPreferredFocus={keyTarget.hasTVPreferredFocus}
      >
        {children}
      </View>
    </ListFocusTargetProvider>
  )
}
