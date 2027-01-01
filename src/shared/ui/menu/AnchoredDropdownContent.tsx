import { type ReactNode } from 'react'
import {
  type LayoutChangeEvent,
  Modal,
  type StyleProp,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import { GestureHandlerRootView, type GestureType } from 'react-native-gesture-handler'
import { type AnimatedStyle } from 'react-native-reanimated'
import { anchoredDropdownStyles, getAnchoredSurfaceStyle } from './anchoredDropdownStyles'
import { AnchoredMenuSurface } from './AnchoredMenuSurface'
import { type MenuPosition } from './computeMenuPosition'
import { MenuBackdrop } from './MenuBackdrop'
import { type MenuTouchGlowProps } from './MenuTouchGlow'

const BACKDROP_TEST_ID = 'anchored-dropdown-backdrop'

/**
 * Modal chrome of one dropdown: transparent Modal, dim backdrop, animated menu surface.
 * @param props - Render wiring assembled by AnchoredDropdown.
 * @param props.animatedStyle - Animated entrance/drag/jelly style of the surface.
 * @param props.backdropDimStyle - Animated opacity style of the dim layer.
 * @param props.children - Menu content rows.
 * @param props.contentAnimatedStyle - Animated over-drag content slide style.
 * @param props.glow - Touch glow diameter and animated style (MenuTouchGlowProps).
 * @param props.isFocusReady - TV: one-shot preferred focus armed after layout.
 * @param props.isMeasured - Menu height measured; gates visibility/pointer events.
 * @param props.isOpen - Presence phase is open; gates interactivity.
 * @param props.isTV - TV skips gesture root and pan gesture.
 * @param props.maxHeight - Viewport height cap for the menu container.
 * @param props.menuProps - Arrow-focus container props (ref + key handler).
 * @param props.menuProps.onKeyDown - Web keyboard handler for arrow navigation.
 * @param props.menuProps.ref - Ref callback wiring the arrow-focus container.
 * @param props.menuStyle - Consumer-supplied static menu container style.
 * @param props.onClose - Guarded close trigger for backdrop and hardware back.
 * @param props.onLayout - Reports measured menu size to AnchoredDropdown.
 * @param props.panGesture - Vertical drag gesture; null on TV / long menus.
 * @param props.position - Computed menu top/right placement.
 * @param props.radiusStyle - Animated corner-radius style for the glass rim.
 * @param props.testID - Test id of the menu container node.
 */
export const AnchoredDropdownContent = ({
  animatedStyle,
  backdropDimStyle,
  children,
  contentAnimatedStyle,
  glow,
  isFocusReady,
  isMeasured,
  isOpen,
  isTV,
  maxHeight,
  menuProps,
  menuStyle,
  onClose,
  onLayout,
  panGesture,
  position,
  radiusStyle,
  testID,
}: {
  animatedStyle: StyleProp<AnimatedStyle<ViewStyle>>
  backdropDimStyle: StyleProp<AnimatedStyle<ViewStyle>>
  children: ReactNode
  contentAnimatedStyle: StyleProp<AnimatedStyle<ViewStyle>>
  glow: MenuTouchGlowProps
  isFocusReady: boolean
  isMeasured: boolean
  isOpen: boolean
  isTV: boolean
  maxHeight: number
  menuProps: { onKeyDown: (event: unknown) => void; ref: (node: null | ViewInstance) => void }
  menuStyle?: StyleProp<ViewStyle>
  onClose: () => void
  onLayout: (event: LayoutChangeEvent) => void
  panGesture: GestureType | null
  position: MenuPosition
  radiusStyle: StyleProp<AnimatedStyle<ViewStyle>>
  testID?: string
}) => {
  const surface = (
    <AnchoredMenuSurface
      isTV={isTV}
      glow={glow}
      testID={testID}
      onLayout={onLayout}
      menuProps={menuProps}
      radiusStyle={radiusStyle}
      isFocusReady={isFocusReady}
      panGesture={isTV ? null : panGesture}
      contentAnimatedStyle={contentAnimatedStyle}
      // On TV the animated opacity rests at 1, so attaching it before the first
      // layout would override the isMeasured gate and paint a zero-size menu.
      animatedStyle={isTV && !isMeasured ? undefined : animatedStyle}
      surfaceStyle={[
        menuStyle,
        getAnchoredSurfaceStyle({ isMeasured, isOpen, maxHeight, position }),
      ]}
    >
      {children}
    </AnchoredMenuSurface>
  )

  const content = (
    <MenuBackdrop
      onClose={onClose}
      isInteractive={isOpen}
      testID={BACKDROP_TEST_ID}
      dimStyle={backdropDimStyle}
    >
      {surface}
    </MenuBackdrop>
  )

  return (
    <Modal transparent animationType='none' onRequestClose={onClose}>
      {isTV ? (
        content
      ) : (
        <GestureHandlerRootView
          testID='anchored-dropdown-gesture-root'
          style={anchoredDropdownStyles.gestureRoot}
        >
          {content}
        </GestureHandlerRootView>
      )}
    </Modal>
  )
}
