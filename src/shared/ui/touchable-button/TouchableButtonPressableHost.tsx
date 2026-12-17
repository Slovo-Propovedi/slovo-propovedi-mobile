import { forwardRef, type ReactNode } from 'react'
import {
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'

type TouchableButtonPressableHostProps = {
  children: ReactNode
  isTV: boolean
  pressOpacity?: number
  style?: StyleProp<ViewStyle>
} & Omit<PressableProps, 'android_disableSound' | 'children' | 'style'>

// Pressable host shared by TV and web: TV needs android_disableSound (the
// focused native view already plays the click), web needs Pressable so
// tabIndex/focus props reach the DOM host with a pressed opacity cue.
export const TouchableButtonPressableHost = forwardRef<
  ViewInstance,
  TouchableButtonPressableHostProps
>(({ children, isTV, pressOpacity, style, ...props }, ref) => (
  <Pressable
    {...props}
    ref={ref}
    android_disableSound={isTV}
    style={({ pressed }) => [
      style,
      Platform.OS === 'web' && pressed && { opacity: pressOpacity ?? 0.2 },
    ]}
  >
    {children}
  </Pressable>
))
TouchableButtonPressableHost.displayName = 'TouchableButtonPressableHost'
