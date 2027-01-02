import { type ReactNode, useState } from 'react'
import { type LayoutChangeEvent, Platform, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  type AnchorRect,
  getMenuMaxWidth,
  getMenuTouchGlowSize,
  getMenuViewport,
  useMenuAnimations,
  useMenuPresence,
  useMenuSurfaceInputs,
} from 'shared/ui/menu'
import { MENU_GAP } from './PlayerMenu.styles'
import { PlayerMenuBackdrop } from './PlayerMenuBackdrop'
import { getPlayerMenuSheetGeometry } from './playerMenuSheetGeometry'
import { PlayerMenuSheetSurface } from './PlayerMenuSheetSurface'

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
  const insets = useSafeAreaInsets()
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
  const { maxHeight, position, rightOffset } = getPlayerMenuSheetGeometry({
    adjustedAnchor,
    anchorContentInset,
    insets,
    menuHeight: menuSize.height,
    viewport,
  })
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

  // Fixed final width: the surface's size morph clips the content, never reflows it.
  const contentWidth = getMenuMaxWidth(viewport)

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
      <PlayerMenuSheetSurface
        isOpen={isOpen}
        maxHeight={maxHeight}
        menuProps={menuProps}
        onLayout={handleLayout}
        panGesture={panGesture}
        rightOffset={rightOffset}
        contentWidth={contentWidth}
        menuShapeStyle={menuShapeStyle}
        menuRadiusStyle={menuRadiusStyle}
        glowAnimatedStyle={glowAnimatedStyle}
        menuAnimatedStyle={menuAnimatedStyle}
        contentAnimatedStyle={contentAnimatedStyle}
        glowSize={getMenuTouchGlowSize(menuSize.width)}
        accessibilityRole={Platform.OS === 'web' ? 'menu' : undefined}
      >
        {children}
      </PlayerMenuSheetSurface>
    </>
  )
}
