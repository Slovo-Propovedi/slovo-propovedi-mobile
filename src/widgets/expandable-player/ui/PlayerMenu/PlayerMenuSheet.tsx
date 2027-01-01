import { type ReactNode, useState } from 'react'
import { type LayoutChangeEvent, Platform, useWindowDimensions } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated from 'react-native-reanimated'
import {
  type AnchorRect,
  getMenuEffectiveMaxHeight,
  getMenuMaxWidth,
  getMenuTouchGlowSize,
  getMenuViewport,
  MENU_GRID_HORIZONTAL_PADDING,
  MenuTouchGlow,
  useMenuAnimations,
  useMenuPresence,
  useMenuSurfaceInputs,
} from 'shared/ui/menu'
import { MENU_GAP, styles } from './PlayerMenu.styles'
import { PlayerMenuBackdrop } from './PlayerMenuBackdrop'
import { PlayerMenuContent } from './PlayerMenuContent'

const WRAPPER_TEST_ID = 'player-menu-wrapper'

export const PlayerMenuSheet = ({
  anchor,
  anchorContentInset = 0,
  children,
  onClose,
  visible,
}: {
  anchor?: AnchorRect | null
  anchorContentInset?: number
  children: ReactNode
  onClose: () => void
  visible: boolean
}) => {
  // Use the same layout/visual viewport contract as AnchoredDropdown so drag
  // limits and clamps agree (web visual viewport differs from window dims).
  const { height: windowHeight, width: windowWidth } = useWindowDimensions()
  const webViewport = Platform.OS === 'web' ? getMenuViewport() : null
  const viewportHeight = webViewport?.height || windowHeight
  const viewportWidth = webViewport?.width || windowWidth
  const dx = webViewport?.dx ?? 0
  const dy = webViewport?.dy ?? 0
  const [menuSize, setMenuSize] = useState({ height: 0, width: 0 })
  const anchorRect = anchor ?? null
  const adjustedAnchor = anchorRect
    ? { ...anchorRect, x: anchorRect.x + dx, y: anchorRect.y + dy }
    : null
  const viewport = { dx, dy, height: viewportHeight, width: viewportWidth }
  // Sheet sits above the anchor (pinned bottom), shifted by glyph inset minus
  // grid padding so the grid right edge lands on the trigger glyph edge.
  const rightOffset = anchorContentInset - MENU_GRID_HORIZONTAL_PADDING
  const position = adjustedAnchor
    ? {
        right: viewportWidth - adjustedAnchor.x - adjustedAnchor.width + rightOffset,
        top: adjustedAnchor.y - menuSize.height,
      }
    : null
  const {
    contentAnimatedStyle,
    glowAnimatedStyle,
    isMorphing,
    menuAnimatedStyle,
    menuRadiusStyle,
    menuShapeStyle,
    panGesture,
    pulseMenuJelly,
    startClose,
    surfaceNodeRef,
  } = useMenuAnimations({
    anchorRect: adjustedAnchor,
    gap: MENU_GAP,
    menuHeight: menuSize.height,
    menuWidth: menuSize.width,
    pin: 'bottom',
    position,
    viewportHeight,
    viewportWidth,
    visible,
  })
  const { isOpen, phase, requestClose } = useMenuPresence({ onClose, startClose, visible })
  const { menuProps } = useMenuSurfaceInputs({
    pulseMenuJelly,
    surfaceNodeRef,
    visible: phase === 'open',
  })

  if (phase === null) return null

  const handleLayout = (event: LayoutChangeEvent) => {
    const { height, width } = event.nativeEvent.layout
    // Freeze the measured target while the shape morph drives the surface size.
    if (menuSize.height > 0 && isMorphing()) return
    if (height !== menuSize.height || width !== menuSize.width) setMenuSize({ height, width })
  }

  return (
    <>
      <PlayerMenuBackdrop
        isOpen={isOpen}
        onClose={requestClose}
        anchor={adjustedAnchor}
        viewportWidth={viewportWidth}
        viewportHeight={viewportHeight}
      />
      <GestureDetector gesture={panGesture}>
        <Animated.View
          testID={WRAPPER_TEST_ID}
          pointerEvents={isOpen ? 'auto' : 'none'}
          style={[styles.menuWrapper, { right: rightOffset }, menuAnimatedStyle]}
        >
          {/* Radius lands on the painted content node (static borderRadius on the
              wrapper would never morph; the wrapper has no background). */}
          <PlayerMenuContent
            menuProps={menuProps}
            onLayout={handleLayout}
            shapeStyle={menuShapeStyle}
            radiusStyle={menuRadiusStyle}
            maxWidth={getMenuMaxWidth(viewport)}
            maxHeight={getMenuEffectiveMaxHeight(viewport, MENU_GAP)}
            accessibilityRole={Platform.OS === 'web' ? 'menu' : undefined}
          >
            <Animated.View style={contentAnimatedStyle}>{children}</Animated.View>
            <MenuTouchGlow style={glowAnimatedStyle} size={getMenuTouchGlowSize(menuSize.width)} />
          </PlayerMenuContent>
        </Animated.View>
      </GestureDetector>
    </>
  )
}
