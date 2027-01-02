import { type ReactNode } from 'react'
import {
  type LayoutChangeEvent,
  Platform,
  type StyleProp,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { FocusRingSurfaceProvider } from '../focus-ring/focusRingSurface'
import { anchoredDropdownStyles } from './anchoredDropdownStyles'
import { type MenuPanGesture } from './createMenuPanGesture'
import { MENU_FOCUS_RING_INSET } from './menuConstants'
import { MenuFocusTrap } from './MenuFocusTrap'
import { MenuGlassBody } from './MenuGlassBody'
import { MenuTouchGlow, type MenuTouchGlowProps } from './MenuTouchGlow'

const CONTENT_TEST_ID = 'anchored-dropdown-content'

/**
 * Menu surface of one dropdown: the absolutely positioned animated container
 * that carries the arrow-focus props and the layout measurement, wrapped in
 * the TV focus trap or the pan gesture detector depending on the platform.
 * @param props - Surface style, animation style, focus and gesture wiring.
 * @param props.animatedStyle - Animated entrance/drag/jelly style.
 * @param props.children - Menu content rows.
 * @param props.contentAnimatedStyle - Animated over-drag content slide style.
 * @param props.contentWidth - Final menu width the content lays out at (fixed during the morph).
 * @param props.glow - Touch glow diameter and animated style (MenuTouchGlowProps).
 * @param props.isFocusReady - TV: one-shot preferred focus armed after layout.
 * @param props.isTV - TV wraps content in the focus trap; no pan gesture there.
 * @param props.menuProps - Arrow-focus container props (ref + key handler).
 * @param props.menuProps.onKeyDown - Web keyboard handler for arrow navigation.
 * @param props.menuProps.ref - Ref callback wiring the arrow-focus container.
 * @param props.onLayout - Reports the measured menu size (first onLayout node).
 * @param props.panGesture - Drag gesture, null when drag is not attached.
 * @param props.radiusStyle - Animated corner-radius style for the glass rim.
 * @param props.shapeStyle - Animated size + corner shape of the painted surface.
 * @param props.surfaceStyle - Static style (consumer menuStyle + placement).
 * @param props.testID - Test id of the container node.
 */
export const AnchoredMenuSurface = ({
  animatedStyle,
  children,
  contentAnimatedStyle,
  contentWidth,
  glow,
  isFocusReady,
  isTV,
  menuProps,
  onLayout,
  panGesture,
  radiusStyle,
  shapeStyle,
  surfaceStyle,
  testID,
}: {
  animatedStyle: StyleProp<AnimatedStyle<ViewStyle>>
  children: ReactNode
  contentAnimatedStyle: StyleProp<AnimatedStyle<ViewStyle>>
  contentWidth: number
  glow: MenuTouchGlowProps
  isFocusReady: boolean
  isTV: boolean
  menuProps: { onKeyDown: (event: unknown) => void; ref: (node: null | ViewInstance) => void }
  onLayout: (event: LayoutChangeEvent) => void
  panGesture: MenuPanGesture | null
  radiusStyle: StyleProp<AnimatedStyle<ViewStyle>>
  shapeStyle: StyleProp<AnimatedStyle<ViewStyle>>
  surfaceStyle: StyleProp<ViewStyle>
  testID?: string
}) => {
  const surface = (
    <Animated.View
      testID={testID}
      {...menuProps}
      onLayout={onLayout}
      style={[surfaceStyle, shapeStyle, animatedStyle]}
      accessibilityRole={Platform.OS === 'web' ? 'menu' : undefined}
    >
      <MenuGlassBody radiusStyle={radiusStyle} />
      <FocusRingSurfaceProvider ringInset={MENU_FOCUS_RING_INSET}>
        {isTV ? (
          <MenuFocusTrap hasTVPreferredFocus={isFocusReady}>{children}</MenuFocusTrap>
        ) : (
          <Animated.View
            testID={CONTENT_TEST_ID}
            style={[
              anchoredDropdownStyles.menuContent,
              // Fixed final width: the surface's animated width/height only
              // clips the content, so its rows never reflow mid-morph.
              { width: contentWidth },
              contentAnimatedStyle,
            ]}
          >
            {children}
          </Animated.View>
        )}
      </FocusRingSurfaceProvider>
      {isTV ? null : <MenuTouchGlow size={glow.size} style={glow.style} />}
    </Animated.View>
  )

  return panGesture ? <GestureDetector gesture={panGesture}>{surface}</GestureDetector> : surface
}
