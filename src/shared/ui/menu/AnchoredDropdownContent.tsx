import { Modal, Pressable } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { hapticLight } from '../../lib/haptics'
import { type AnchoredDropdownContentProps } from './AnchoredDropdown.types'
import { anchoredDropdownStyles, getAnchoredSurfaceStyle } from './anchoredDropdownStyles'
import { AnchoredMenuSurface } from './AnchoredMenuSurface'
import { getMenuMaxWidth } from './menuConstants'
import { MenuMorphContext } from './menuMorphContext'
import { MenuScrollContext } from './menuScrollContext'

const BACKDROP_TEST_ID = 'anchored-dropdown-backdrop'

/**
 * Modal chrome of one dropdown: transparent Modal, transparent dismissal
 * backdrop (press closes with a haptic, no dim over the content) and the
 * animated menu surface painted above it.
 * @param props - Render wiring assembled by AnchoredDropdown.
 * @param props.animatedStyle - Animated entrance/drag/jelly style of the surface.
 * @param props.children - Menu content rows.
 * @param props.contentAnimatedStyle - Animated over-drag content slide style.
 * @param props.glow - Touch glow diameter and animated style (MenuTouchGlowProps).
 * @param props.isFocusReady - TV: one-shot preferred focus armed after layout.
 * @param props.isMeasured - Menu height measured; gates visibility/pointer events.
 * @param props.isOpen - Presence phase is open; gates interactivity.
 * @param props.isShapeSettled - Surface morph landed; exposed to the content scrollbar gate.
 * @param props.isTV - TV skips gesture root and pan gesture.
 * @param props.maxHeight - Viewport height cap for the menu container.
 * @param props.menuProps - Arrow-focus container props (ref + web key handler).
 * @param props.menuStyle - Consumer-supplied static menu container style.
 * @param props.onClose - Guarded close trigger for backdrop and hardware back.
 * @param props.onLayout - Reports measured menu size to AnchoredDropdown.
 * @param props.panGesture - Vertical drag gesture; null on TV / long menus.
 * @param props.position - Computed menu top/right placement.
 * @param props.radiusStyle - Animated corner-radius style for the glass rim.
 * @param props.scroll - Live inner-scroll state provided to the menu content.
 * @param props.shapeStyle - Animated size + corner shape of the painted surface.
 * @param props.testID - Test id of the menu container node.
 * @param props.viewport - Current viewport (drives the dynamic width cap).
 */
export const AnchoredDropdownContent = ({
  animatedStyle,
  children,
  contentAnimatedStyle,
  glow,
  isFocusReady,
  isMeasured,
  isOpen,
  isShapeSettled,
  isTV,
  maxHeight,
  menuProps,
  menuStyle,
  onClose,
  onLayout,
  panGesture,
  position,
  radiusStyle,
  scroll,
  shapeStyle,
  testID,
  viewport,
}: AnchoredDropdownContentProps) => {
  // Content is laid out at the surface's final width so the animated width/
  // height morph clips it instead of reflowing the rows every frame.
  const contentWidth = getMenuMaxWidth(viewport)
  const surface = (
    <AnchoredMenuSurface
      isTV={isTV}
      glow={glow}
      testID={testID}
      onLayout={onLayout}
      menuProps={menuProps}
      shapeStyle={shapeStyle}
      radiusStyle={radiusStyle}
      contentWidth={contentWidth}
      isFocusReady={isFocusReady}
      panGesture={isTV ? null : panGesture}
      contentAnimatedStyle={contentAnimatedStyle}
      // On TV the animated opacity rests at 1, so attaching it before the first
      // layout would override the isMeasured gate and paint a zero-size menu.
      animatedStyle={isTV && !isMeasured ? undefined : animatedStyle}
      surfaceStyle={[
        menuStyle,
        getAnchoredSurfaceStyle({ isMeasured, isOpen, maxHeight, position, viewport }),
      ]}
    >
      <MenuMorphContext.Provider value={isShapeSettled}>
        <MenuScrollContext.Provider value={scroll}>{children}</MenuScrollContext.Provider>
      </MenuMorphContext.Provider>
    </AnchoredMenuSurface>
  )

  const content = (
    <Pressable
      tabIndex={-1}
      onPress={onClose}
      onPressIn={hapticLight}
      testID={BACKDROP_TEST_ID}
      style={anchoredDropdownStyles.backdrop}
      pointerEvents={isOpen ? 'auto' : 'none'}
    >
      {surface}
    </Pressable>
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
