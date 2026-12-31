import { useEffect, useState } from 'react'
import {
  type LayoutChangeEvent,
  Modal,
  Platform,
  Pressable,
  useWindowDimensions,
  View,
} from 'react-native'
import { useMenuArrowFocus } from '../../lib/arrow-group'
import { useEscapeKey } from '../../lib/escape-key/useEscapeKey'
import { hapticLight } from '../../lib/haptics'
import { FocusRingSurfaceProvider } from '../focus-ring/focusRingSurface'
import { type AnchoredDropdownProps } from './AnchoredDropdown.types'
import { anchoredDropdownStyles } from './anchoredDropdownStyles'
import { type AnchorRect } from './anchorRect'
import { computeMenuPosition, getMenuMaxHeight } from './computeMenuPosition'
import { MenuFocusTrap } from './MenuFocusTrap'
import { useTvMenuFocus } from './useTvMenuFocus'
import { useViewportSync } from './useViewportSync'

const DEFAULT_GAP = 4
const BACKDROP_TEST_ID = 'anchored-dropdown-backdrop'

export const AnchoredDropdown = ({
  anchor,
  anchorRef,
  children,
  gap = DEFAULT_GAP,
  menuStyle,
  onClose,
  placement = 'above',
  returnFocusRef,
  testID,
  visible,
}: AnchoredDropdownProps) => {
  const [menuSize, setMenuSize] = useState({ height: 0, width: 0 })
  const [anchorRect, setAnchorRect] = useState<AnchorRect | null>(anchor)
  const [prevAnchor, setPrevAnchor] = useState<AnchorRect | null>(anchor)
  const { isFocusReady, isTV, markMenuLaidOut } = useTvMenuFocus({ returnFocusRef, visible })
  const { menuProps } = useMenuArrowFocus({ visible })
  const { height: windowHeight, width: windowWidth } = useWindowDimensions()
  const { tick, viewport } = useViewportSync({
    height: windowHeight,
    visible,
    width: windowWidth,
  })

  // Adjust state during render (React-documented pattern): when the parent
  // re-measures the button (menu re-opened at a new position), adopt the fresh
  // rect immediately instead of syncing it in an effect.
  if (anchor !== prevAnchor) {
    setPrevAnchor(anchor)
    setAnchorRect(anchor)
  }

  useEscapeKey({
    enabled: Platform.OS === 'web' && visible,
    onEscape: onClose,
  })

  // The parent measures the trigger button once at open; on window resize the
  // button may move, so re-measure it while the menu is open to keep the menu
  // anchored to the button. The clamps in computeMenuPosition still guarantee
  // the menu never leaves the viewport.
  useEffect(() => {
    if (!visible || !anchorRef?.current) return
    anchorRef.current.measureInWindow((x: number, y: number, width: number, height: number) => {
      setAnchorRect({ height, width, x, y })
    })
  }, [anchorRef, visible, windowHeight, windowWidth, tick])

  if (!visible || !anchorRect) return null

  const isMeasured = menuSize.height > 0
  const { right, top } = computeMenuPosition(
    { ...anchorRect, x: anchorRect.x + viewport.dx, y: anchorRect.y + viewport.dy },
    menuSize,
    viewport,
    gap,
    placement,
  )

  const handleLayout = (event: LayoutChangeEvent) => {
    const { height, width } = event.nativeEvent.layout
    if (height !== menuSize.height || width !== menuSize.width) setMenuSize({ height, width })
    markMenuLaidOut(height)
  }

  return (
    <Modal transparent animationType='none' onRequestClose={onClose}>
      <Pressable
        tabIndex={-1}
        onPress={onClose}
        onPressIn={hapticLight}
        testID={BACKDROP_TEST_ID}
        style={anchoredDropdownStyles.backdrop}
      >
        <View
          testID={testID}
          {...menuProps}
          onLayout={handleLayout}
          accessibilityRole={Platform.OS === 'web' ? 'menu' : undefined}
          style={[
            menuStyle,
            {
              maxHeight: getMenuMaxHeight(viewport, gap),
              opacity: isMeasured ? 1 : 0,
              pointerEvents: isMeasured ? 'auto' : 'none',
              position: 'absolute',
              right,
              top,
            },
          ]}
        >
          <FocusRingSurfaceProvider>
            {isTV ? (
              <MenuFocusTrap hasTVPreferredFocus={isFocusReady}>{children}</MenuFocusTrap>
            ) : (
              children
            )}
          </FocusRingSurfaceProvider>
        </View>
      </Pressable>
    </Modal>
  )
}
