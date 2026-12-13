import { type ReactNode } from 'react'
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native'
import { type ListFocusContainerBindings } from '../../lib/list-focus-rows/dpadListFocusGate'

/**
 * Wrapper of a keyboard/TV focus list. It is a plain layout `View` on web and
 * iOS; on an Android D-pad platform (TV, or a phone/tablet with a hardware
 * keyboard) that opted into the native gate it is the list's entry target —
 * focusable and pressable until the list is entered, inert afterwards.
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
  const { onKeyDown, pressTarget, ref } = bindings

  // No press target: web and iOS keep the exact pre-extension layout node.
  if (pressTarget === undefined)
    return (
      <View ref={ref} style={style} onKeyDown={onKeyDown}>
        {children}
      </View>
    )

  return (
    <Pressable
      style={style}
      onBlur={pressTarget.onBlur}
      onFocus={pressTarget.onFocus}
      onPress={pressTarget.onPress}
      // The Pressable default keeps focusability unconditional; the entry state
      // must own it, so the native focus engine can land on the container only
      // while the list is closed and leaves it once the rows open.
      focusable={pressTarget.focusable}
      hasTVPreferredFocus={pressTarget.hasTVPreferredFocus}
    >
      {children}
    </Pressable>
  )
}
