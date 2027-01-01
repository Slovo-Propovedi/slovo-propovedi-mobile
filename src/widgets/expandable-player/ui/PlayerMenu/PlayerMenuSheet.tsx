import { type ReactNode, useState } from 'react'
import { type LayoutChangeEvent, Platform, Pressable, useWindowDimensions } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated from 'react-native-reanimated'
import { useMenuArrowFocus } from 'shared/lib/arrow-group'
import { hapticLight } from 'shared/lib/haptics'
import {
  type AnchorRect,
  computeMenuPosition,
  getMenuTouchGlowSize,
  getMenuViewport,
  MenuTouchGlow,
  useMenuAnimations,
  useMenuPresence,
} from 'shared/ui/menu'
import { styles } from './PlayerMenu.styles'
import { PlayerMenuContent } from './PlayerMenuContent'

const BACKDROP_TEST_ID = 'player-menu-backdrop'
const WRAPPER_TEST_ID = 'player-menu-wrapper'
const MENU_GAP = 4

export const PlayerMenuSheet = ({
  anchor,
  children,
  onClose,
  visible,
}: {
  anchor?: AnchorRect | null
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
  const position = adjustedAnchor
    ? computeMenuPosition(adjustedAnchor, menuSize, viewport, MENU_GAP, 'above')
    : null
  const {
    backdropDimStyle,
    contentAnimatedStyle,
    glowAnimatedStyle,
    menuAnimatedStyle,
    menuRadiusStyle,
    panGesture,
    startClose,
  } = useMenuAnimations({
    anchorRect: adjustedAnchor,
    gap: MENU_GAP,
    menuHeight: menuSize.height,
    menuWidth: menuSize.width,
    position,
    viewportHeight,
    viewportWidth,
    visible,
  })
  const { isOpen, phase, requestClose } = useMenuPresence({ onClose, startClose, visible })
  const { menuProps } = useMenuArrowFocus({ visible: phase === 'open' })

  if (phase === null) return null

  // The backdrop is positioned against the anchor's wrapper (menuContainer), so
  // the old fixed -999 span fell short on wide desktop viewports where the ⋮
  // sits near the right edge. Derive the insets from the measured anchor and the
  // window so the dim always spans the whole viewport; before the first measure
  // keep the old wide fallback span.
  const backdropInset = adjustedAnchor
    ? {
        bottom: adjustedAnchor.y + adjustedAnchor.height - viewportHeight,
        left: -adjustedAnchor.x,
        right: adjustedAnchor.x + adjustedAnchor.width - viewportWidth,
        top: -adjustedAnchor.y,
      }
    : styles.backdropFallbackInset

  const handleLayout = (event: LayoutChangeEvent) => {
    const { height, width } = event.nativeEvent.layout
    if (height !== menuSize.height || width !== menuSize.width) setMenuSize({ height, width })
  }

  return (
    <>
      <Animated.View
        testID={BACKDROP_TEST_ID}
        pointerEvents={isOpen ? 'auto' : 'none'}
        style={[styles.backdrop, backdropInset, backdropDimStyle]}
      >
        <Pressable
          tabIndex={-1}
          focusable={false}
          onPress={requestClose}
          onPressIn={hapticLight}
          style={styles.backdropPressable}
        />
      </Animated.View>
      <GestureDetector gesture={panGesture}>
        <Animated.View
          testID={WRAPPER_TEST_ID}
          pointerEvents={isOpen ? 'auto' : 'none'}
          style={[styles.menuWrapper, menuAnimatedStyle]}
        >
          {/* Radius lands on the painted content node (static borderRadius on the
              wrapper would never morph; the wrapper has no background). */}
          <PlayerMenuContent
            menuProps={menuProps}
            onLayout={handleLayout}
            radiusStyle={menuRadiusStyle}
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
