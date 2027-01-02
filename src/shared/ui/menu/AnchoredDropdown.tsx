import { useState } from 'react'
import { type LayoutChangeEvent, Platform, useWindowDimensions } from 'react-native'
import { useEscapeKey } from '../../lib/escape-key/useEscapeKey'
import { type AnchoredDropdownProps } from './AnchoredDropdown.types'
import { AnchoredDropdownContent } from './AnchoredDropdownContent'
import { type AnchorRect } from './anchorRect'
import { MENU_DEFAULT_GAP } from './computeMenuPosition'
import { getMenuTouchGlowSize } from './menuConstants'
import { useAnchoredMenuGeometry } from './useAnchoredMenuGeometry'
import { useMenuAnchorResync } from './useMenuAnchorResync'
import { useMenuAnimations } from './useMenuAnimations'
import { useMenuPresence } from './useMenuPresence'
import { useMenuSurfaceInputs } from './useMenuSurfaceInputs'
import { useTvMenuFocus } from './useTvMenuFocus'
import { useViewportSync } from './useViewportSync'

export const AnchoredDropdown = ({
  anchor,
  anchorContentInset = 0,
  anchorRef,
  children,
  gap = MENU_DEFAULT_GAP,
  gridItemCount,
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
  const { height: windowHeight, width: windowWidth } = useWindowDimensions()
  const { tick, viewport } = useViewportSync({
    height: windowHeight,
    visible,
    width: windowWidth,
  })

  // Adjust state during render (React-documented pattern): a re-measured
  // anchor (menu re-opened elsewhere) is adopted without an effect pass.
  if (anchor !== prevAnchor) {
    setPrevAnchor(anchor)
    setAnchorRect(anchor)
  }

  const { adjustedAnchor, maxHeight, position } = useAnchoredMenuGeometry({
    anchorContentInset,
    anchorRect,
    gap,
    menuSize,
    placement,
    viewport,
  })
  const {
    contentAnimatedStyle,
    glowAnimatedStyle,
    isMorphing,
    isShapeSettled,
    menuAnimatedStyle,
    menuRadiusStyle,
    menuShapeStyle,
    panGesture,
    pulseMenuJelly,
    scroll,
    startClose,
    surfaceNodeRef,
  } = useMenuAnimations({
    anchorRect: adjustedAnchor,
    gap,
    menuHeight: menuSize.height,
    menuWidth: menuSize.width,
    position,
    viewportHeight: viewport.height,
    viewportWidth: viewport.width,
    visible,
  })
  const { menuProps } = useMenuSurfaceInputs({
    gridItemCount,
    pulseMenuJelly,
    surfaceNodeRef,
    visible,
  })
  const { isOpen, phase, requestClose } = useMenuPresence({ onClose, startClose, visible })

  useEscapeKey({ enabled: Platform.OS === 'web' && isOpen, onEscape: requestClose })
  useMenuAnchorResync({ anchorRef, setAnchorRect, tick, visible, windowHeight, windowWidth })

  if (phase === null || !anchorRect || !position) return null

  const handleLayout = (event: LayoutChangeEvent) => {
    const { height, width } = event.nativeEvent.layout
    markMenuLaidOut(height)
    // Freeze the measured target while the morph drives the surface size.
    if (menuSize.height > 0 && isMorphing()) return
    if (height !== menuSize.height || width !== menuSize.width) setMenuSize({ height, width })
  }

  const glow = { size: getMenuTouchGlowSize(menuSize.width), style: glowAnimatedStyle }

  return (
    <AnchoredDropdownContent
      isTV={isTV}
      glow={glow}
      isOpen={isOpen}
      testID={testID}
      scroll={scroll}
      position={position}
      viewport={viewport}
      menuProps={menuProps}
      menuStyle={menuStyle}
      maxHeight={maxHeight}
      onClose={requestClose}
      onLayout={handleLayout}
      panGesture={panGesture}
      isFocusReady={isFocusReady}
      shapeStyle={menuShapeStyle}
      radiusStyle={menuRadiusStyle}
      isShapeSettled={isShapeSettled}
      isMeasured={menuSize.height > 0}
      animatedStyle={menuAnimatedStyle}
      contentAnimatedStyle={contentAnimatedStyle}
    >
      {children}
    </AnchoredDropdownContent>
  )
}
