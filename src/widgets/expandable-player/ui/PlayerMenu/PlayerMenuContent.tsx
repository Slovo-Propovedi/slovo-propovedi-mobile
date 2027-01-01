import { type ReactNode } from 'react'
import {
  type LayoutChangeEvent,
  type StyleProp,
  useWindowDimensions,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { FocusRingSurfaceProvider } from 'shared/ui'
import {
  getMenuEffectiveMaxHeight,
  getMenuMaxWidth,
  MENU_FOCUS_RING_INSET,
  MenuGlassBody,
} from 'shared/ui/menu'
import { MENU_GAP, styles } from './PlayerMenu.styles'

/**
 * Painted menu surface for the player sheet. Owns the background + animated
 * shape (size + corner radius morph) so the shape is visible on the node
 * that actually draws the menu, not on a transparent wrapper. The glass rim
 * follows the same animated radius and rows inset their focus rings so the
 * rounded clip never cuts either. Width/height caps default to the window
 * dimensions when the caller (the anchored, non-portal variant) does not
 * supply the viewport-derived ones.
 * @param props - Painted surface props.
 * @param props.accessibilityRole - Web role forwarded to the menu container.
 * @param props.children - Menu rows/content.
 * @param props.maxHeight - Viewport-derived height cap; derived from the window when omitted.
 * @param props.maxWidth - Viewport-derived width cap; derived from the window when omitted.
 * @param props.menuProps - Arrow-focus container props.
 * @param props.menuProps.onKeyDown - Web keyboard handler for arrow navigation.
 * @param props.menuProps.ref - Ref callback wiring the arrow-focus container.
 * @param props.onLayout - Reports measured menu size.
 * @param props.radiusStyle - Animated corner-radius morph style.
 * @param props.shapeStyle - Animated size + corner shape of the painted surface.
 * @returns The painted animated menu container.
 */
export const PlayerMenuContent = ({
  accessibilityRole,
  children,
  maxHeight,
  maxWidth,
  menuProps,
  onLayout,
  radiusStyle,
  shapeStyle,
}: {
  accessibilityRole?: 'menu'
  children: ReactNode
  maxHeight?: number
  maxWidth?: number
  menuProps?: {
    onKeyDown: (event: unknown) => void
    ref: (node: null | ViewInstance) => void
  }
  onLayout?: (event: LayoutChangeEvent) => void
  radiusStyle?: StyleProp<AnimatedStyle<ViewStyle>>
  shapeStyle?: StyleProp<AnimatedStyle<ViewStyle>>
}) => {
  const insets = useSafeAreaInsets()
  const { height, width } = useWindowDimensions()
  // Uniform menu width: the viewport cap is also the floor, so short-label
  // menus stay as wide as long-label ones (labels wrap inside).
  const widthCap = maxWidth ?? getMenuMaxWidth({ height, width })

  return (
    <Animated.View
      {...menuProps}
      onLayout={onLayout}
      accessibilityRole={accessibilityRole}
      style={[
        styles.menuContainer,
        {
          maxHeight: maxHeight ?? getMenuEffectiveMaxHeight({ height }, MENU_GAP, insets),
          maxWidth: widthCap,
          minWidth: widthCap,
        },
        shapeStyle,
      ]}
    >
      <MenuGlassBody radiusStyle={radiusStyle} />
      <FocusRingSurfaceProvider ringInset={MENU_FOCUS_RING_INSET}>
        {children}
      </FocusRingSurfaceProvider>
    </Animated.View>
  )
}
