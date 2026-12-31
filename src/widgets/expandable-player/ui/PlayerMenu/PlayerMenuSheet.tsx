import { type ReactNode, useState } from 'react'
import { type LayoutChangeEvent, Platform, Pressable, useWindowDimensions } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated from 'react-native-reanimated'
import { useMenuArrowFocus } from 'shared/lib/arrow-group'
import { hapticLight } from 'shared/lib/haptics'
import {
  type AnchorRect,
  computeMenuPosition,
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
  const { height: viewportHeight, width: viewportWidth } = useWindowDimensions()
  const [menuSize, setMenuSize] = useState({ height: 0, width: 0 })
  const anchorRect = anchor ?? null
  const viewport = { height: viewportHeight, width: viewportWidth }
  const position = anchorRect
    ? computeMenuPosition(anchorRect, menuSize, viewport, MENU_GAP, 'above')
    : null
  const { backdropDimStyle, menuAnimatedStyle, panGesture, startClose } = useMenuAnimations({
    anchorRect,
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
  const backdropInset = anchorRect
    ? {
        bottom: anchorRect.y + anchorRect.height - viewportHeight,
        left: -anchorRect.x,
        right: anchorRect.x + anchorRect.width - viewportWidth,
        top: -anchorRect.y,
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
          <PlayerMenuContent
            menuProps={menuProps}
            onLayout={handleLayout}
            accessibilityRole={Platform.OS === 'web' ? 'menu' : undefined}
          >
            {children}
          </PlayerMenuContent>
        </Animated.View>
      </GestureDetector>
    </>
  )
}
