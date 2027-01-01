import { useEffect, useState } from 'react'
import { type LayoutChangeEvent, Platform, useWindowDimensions } from 'react-native'
import { useEscapeKey } from '../../lib/escape-key/useEscapeKey'
import { type AnchoredDropdownProps } from './AnchoredDropdown.types'
import { AnchoredDropdownContent } from './AnchoredDropdownContent'
import { type AnchorRect, measureAnchorRect } from './anchorRect'
import { computeMenuPosition, getMenuEffectiveMaxHeight } from './computeMenuPosition'
import { getMenuTouchGlowSize } from './menuConstants'
import { useMenuAnimations } from './useMenuAnimations'
import { useMenuPresence } from './useMenuPresence'
import { useMenuSurfaceInputs } from './useMenuSurfaceInputs'
import { useTvMenuFocus } from './useTvMenuFocus'
import { useViewportSync } from './useViewportSync'

const DEFAULT_GAP = 4

export const AnchoredDropdown = ({
  anchor,
  anchorRef,
  children,
  gap = DEFAULT_GAP,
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

  const adjustedAnchor = anchorRect
    ? { ...anchorRect, x: anchorRect.x + viewport.dx, y: anchorRect.y + viewport.dy }
    : null
  const position = adjustedAnchor
    ? computeMenuPosition(adjustedAnchor, menuSize, viewport, gap, placement)
    : null
  const {
    backdropDimStyle,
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

  // On window resize the button may move: re-measure it while the menu is open
  // to keep the menu anchored (position clamps keep it in the viewport).
  useEffect(() => {
    if (!visible || !anchorRef?.current) return
    measureAnchorRect(anchorRef, setAnchorRect)
  }, [anchorRef, visible, windowHeight, windowWidth, tick])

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
      position={position}
      viewport={viewport}
      menuProps={menuProps}
      menuStyle={menuStyle}
      onClose={requestClose}
      onLayout={handleLayout}
      panGesture={panGesture}
      isFocusReady={isFocusReady}
      shapeStyle={menuShapeStyle}
      radiusStyle={menuRadiusStyle}
      isMeasured={menuSize.height > 0}
      animatedStyle={menuAnimatedStyle}
      backdropDimStyle={backdropDimStyle}
      contentAnimatedStyle={contentAnimatedStyle}
      maxHeight={getMenuEffectiveMaxHeight(viewport, gap)}
    >
      {children}
    </AnchoredDropdownContent>
  )
}
