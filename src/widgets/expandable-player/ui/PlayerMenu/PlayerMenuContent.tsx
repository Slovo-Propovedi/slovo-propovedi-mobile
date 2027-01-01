import { type ReactNode } from 'react'
import {
  type LayoutChangeEvent,
  type StyleProp,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { useTheme } from 'shared/ui/theme'
import { styles } from './PlayerMenu.styles'

/**
 * Painted menu surface for the player sheet. Owns the background + animated
 * corner radius (the droplet/jelly morph) so the shape is visible on the node
 * that actually draws the menu, not on a transparent wrapper.
 * @param props - Painted surface props.
 * @param props.accessibilityRole - Web role forwarded to the menu container.
 * @param props.children - Menu rows/content.
 * @param props.menuProps - Arrow-focus container props.
 * @param props.menuProps.onKeyDown - Web keyboard handler for arrow navigation.
 * @param props.menuProps.ref - Ref callback wiring the arrow-focus container.
 * @param props.onLayout - Reports measured menu size.
 * @param props.radiusStyle - Animated corner-radius morph style.
 * @returns The painted animated menu container.
 */
export const PlayerMenuContent = ({
  accessibilityRole,
  children,
  menuProps,
  onLayout,
  radiusStyle,
}: {
  accessibilityRole?: 'menu'
  children: ReactNode
  menuProps?: {
    onKeyDown: (event: unknown) => void
    ref: (node: null | ViewInstance) => void
  }
  onLayout?: (event: LayoutChangeEvent) => void
  radiusStyle?: StyleProp<AnimatedStyle<ViewStyle>>
}) => {
  const { currentTheme } = useTheme()

  return (
    <Animated.View
      {...menuProps}
      onLayout={onLayout}
      accessibilityRole={accessibilityRole}
      style={[styles.menuContainer, { backgroundColor: currentTheme.surface }, radiusStyle]}
    >
      {children}
    </Animated.View>
  )
}
