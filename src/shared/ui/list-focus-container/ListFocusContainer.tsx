import { type ReactNode } from 'react'
import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native'
import { type ListFocusContainerBindings } from '../../lib/list-focus-rows/tvListFocusGate'

/**
 * Wrapper of a keyboard/TV focus list. It is a plain layout `View` on phones and
 * web; on a D-pad TV that opted into the native gate it is the list's entry
 * target — focusable and pressable until the list is entered, inert afterwards.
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

  // No press target: phones and web keep the exact pre-extension layout node.
  if (pressTarget === undefined)
    return (
      <View ref={ref} style={style} onKeyDown={onKeyDown}>
        {children}
      </View>
    )

  return (
    <Pressable
      style={style}
      onPress={pressTarget.onPress}
      focusable={pressTarget.focusable}
      hasTVPreferredFocus={pressTarget.hasTVPreferredFocus}
    >
      {children}
    </Pressable>
  )
}
