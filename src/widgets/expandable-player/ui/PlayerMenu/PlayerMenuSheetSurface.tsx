import { type ReactNode } from 'react'
import {
  type LayoutChangeEvent,
  type StyleProp,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { type MenuPanGesture, MenuTouchGlow } from 'shared/ui/menu'
import { styles } from './PlayerMenu.styles'
import { PlayerMenuContent } from './PlayerMenuContent'

const WRAPPER_TEST_ID = 'player-menu-wrapper'

/**
 * Animated surface of the player menu sheet: the scaled/translated wrapper,
 * the painted glass content (shape + radius morph) and the inner content layer
 * laid out at the final menu width so the size morph only clips it.
 * @param props - Surface styles, content and measured layout wiring.
 * @param props.accessibilityRole - Web role forwarded to the menu container.
 * @param props.children - Menu rows/content.
 * @param props.contentAnimatedStyle - Animated over-drag content slide style.
 * @param props.contentWidth - Final menu width the content lays out at.
 * @param props.glowAnimatedStyle - Animated touch glow position/opacity style.
 * @param props.glowSize - Touch glow diameter in px.
 * @param props.isOpen - Presence phase is open; gates interactivity.
 * @param props.maxHeight - Viewport-derived height cap.
 * @param props.menuAnimatedStyle - Animated wrapper entrance/drag/jelly style.
 * @param props.menuProps - Arrow-focus container props.
 * @param props.menuProps.onKeyDown - Web keyboard handler for arrow navigation.
 * @param props.menuProps.ref - Ref callback wiring the arrow-focus container.
 * @param props.menuRadiusStyle - Animated corner-radius morph style.
 * @param props.menuShapeStyle - Animated size + corner shape style.
 * @param props.onLayout - Reports measured menu size.
 * @param props.panGesture - Vertical drag gesture attached over the surface.
 * @param props.rightOffset - Horizontal offset from the trigger glyph inset.
 */
export const PlayerMenuSheetSurface = ({
  accessibilityRole,
  children,
  contentAnimatedStyle,
  contentWidth,
  glowAnimatedStyle,
  glowSize,
  isOpen,
  maxHeight,
  menuAnimatedStyle,
  menuProps,
  menuRadiusStyle,
  menuShapeStyle,
  onLayout,
  panGesture,
  rightOffset,
}: {
  accessibilityRole?: 'menu'
  children: ReactNode
  contentAnimatedStyle: StyleProp<AnimatedStyle<ViewStyle>>
  contentWidth: number
  glowAnimatedStyle: StyleProp<AnimatedStyle<ViewStyle>>
  glowSize: number
  isOpen: boolean
  maxHeight: number
  menuAnimatedStyle: StyleProp<AnimatedStyle<ViewStyle>>
  menuProps: { onKeyDown: (event: unknown) => void; ref: (node: null | ViewInstance) => void }
  menuRadiusStyle: StyleProp<AnimatedStyle<ViewStyle>>
  menuShapeStyle: StyleProp<AnimatedStyle<ViewStyle>>
  onLayout: (event: LayoutChangeEvent) => void
  panGesture: MenuPanGesture
  rightOffset: number
}) => (
  <GestureDetector gesture={panGesture}>
    <Animated.View
      testID={WRAPPER_TEST_ID}
      pointerEvents={isOpen ? 'auto' : 'none'}
      style={[styles.menuWrapper, { right: rightOffset }, menuAnimatedStyle]}
    >
      {/* Radius lands on the painted content node (static borderRadius on the
          wrapper would never morph; the wrapper has no background). */}
      <PlayerMenuContent
        onLayout={onLayout}
        menuProps={menuProps}
        maxHeight={maxHeight}
        maxWidth={contentWidth}
        shapeStyle={menuShapeStyle}
        radiusStyle={menuRadiusStyle}
        accessibilityRole={accessibilityRole}
      >
        <Animated.View
          style={[{ alignSelf: 'flex-end', width: contentWidth }, contentAnimatedStyle]}
        >
          {children}
        </Animated.View>
        <MenuTouchGlow size={glowSize} style={glowAnimatedStyle} />
      </PlayerMenuContent>
    </Animated.View>
  </GestureDetector>
)
