import { type ReactNode } from 'react'
import {
  type LayoutChangeEvent,
  type StyleProp,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { FocusRingSurfaceProvider } from 'shared/ui'
import { MENU_FOCUS_RING_INSET, MenuGlassBody } from 'shared/ui/menu'
import { styles } from './PlayerMenu.styles'

/**
 * Painted menu surface for the player sheet. Owns the background + animated
 * corner radius (the droplet/jelly morph) so the shape is visible on the node
 * that actually draws the menu, not on a transparent wrapper. The glass rim
 * follows the same animated radius and rows inset their focus rings so the
 * rounded clip never cuts either.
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
}) => (
  <Animated.View
    {...menuProps}
    onLayout={onLayout}
    accessibilityRole={accessibilityRole}
    style={[styles.menuContainer, radiusStyle]}
  >
    <MenuGlassBody radiusStyle={radiusStyle} />
    <FocusRingSurfaceProvider ringInset={MENU_FOCUS_RING_INSET}>
      {children}
    </FocusRingSurfaceProvider>
  </Animated.View>
)
