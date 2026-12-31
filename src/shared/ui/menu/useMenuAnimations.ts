import { useCallback, useEffect, useRef } from 'react'
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { type AnchorRect } from './anchorRect'
import { type MenuPosition } from './computeMenuPosition'
import {
  MENU_CORNER_RADIUS,
  MENU_DIM_FADE_MS,
  MENU_DIM_OPACITY,
  MENU_ENTRANCE_START_SCALE,
  MENU_OPEN_FADE_MS,
  MENU_OPEN_SCALE_MS,
} from './menuConstants'
import { runMenuClose } from './runMenuClose'
import { useMenuAnimatedStyles } from './useMenuAnimatedStyles'
import { useMenuPanGesture } from './useMenuPanGesture'
import { useMenuPivot } from './useMenuPivot'

/**
 * Reanimated model of one dropdown menu surface: entrance scale/opacity/dim,
 * exit collapse toward the anchor, and the rubber-band vertical drag.
 * Animations are skipped on TV (values rest at full scale/opacity, close is
 * synchronous). The drag only exists while the menu fits without scrolling.
 * @param params - Anchor, placement, viewport and open phase.
 * @param params.anchorRect - Anchor rect in viewport-corrected coordinates.
 * @param params.gap - Margin kept from the window edges.
 * @param params.visible - Visibility prop; an open transition starts the entrance.
 * @param params.menuHeight - Measured menu height in px (0 until laid out).
 * @param params.menuWidth - Measured menu width in px (0 until laid out).
 * @param params.position - Computed top/right placement, null without an anchor.
 * @param params.viewportHeight - Layout viewport height in px.
 * @param params.viewportWidth - Layout viewport width in px.
 * @returns Animated styles, the pan gesture and the close starter.
 */
export const useMenuAnimations = ({
  anchorRect,
  gap,
  menuHeight,
  menuWidth,
  position,
  viewportHeight,
  viewportWidth,
  visible,
}: {
  anchorRect: AnchorRect | null
  gap: number
  menuHeight: number
  menuWidth: number
  position: MenuPosition | null
  viewportHeight: number
  viewportWidth: number
  visible: boolean
}) => {
  const isTV = isTVPlatform()
  const scale = useSharedValue(isTV ? 1 : MENU_ENTRANCE_START_SCALE)
  const opacity = useSharedValue(isTV ? 1 : 0)
  const dimOpacity = useSharedValue(isTV ? MENU_DIM_OPACITY : 0)
  const dragY = useSharedValue(0)
  const dragStart = useSharedValue(0)
  const jellyScaleX = useSharedValue(1)
  const jellyScaleY = useSharedValue(1)
  const jellyRadius = useSharedValue(MENU_CORNER_RADIUS)
  const hasOpened = useRef(false)
  // Pivot delta (anchor center - menu center) keeps the scaling menu visually
  // pinned to the anchor while `scale` runs from 0.2 to 1.
  const { pivotX, pivotY } = useMenuPivot({
    anchorRect,
    menuHeight,
    menuWidth,
    position,
    viewportWidth,
  })

  useEffect(() => {
    if (isTV || !visible || menuHeight <= 0 || hasOpened.current) return
    hasOpened.current = true
    scale.value = withTiming(1, {
      duration: MENU_OPEN_SCALE_MS,
      easing: Easing.out(Easing.cubic),
    })
    opacity.value = withTiming(1, { duration: MENU_OPEN_FADE_MS })
    dimOpacity.value = withTiming(MENU_DIM_OPACITY, { duration: MENU_DIM_FADE_MS })
  }, [dimOpacity, isTV, menuHeight, opacity, scale, visible])

  const startClose = useCallback(
    (done: () => void) => {
      if (isTV) {
        done()
        return
      }
      // Re-arms the entrance for a later reopen.
      hasOpened.current = false
      runMenuClose(
        { dimOpacity, dragY, jellyRadius, jellyScaleX, jellyScaleY, opacity, scale },
        done,
      )
    },
    [dimOpacity, dragY, isTV, jellyRadius, jellyScaleX, jellyScaleY, opacity, scale],
  )

  const { backdropDimStyle, menuAnimatedStyle } = useMenuAnimatedStyles({
    dimOpacity,
    dragY,
    jellyRadius,
    jellyScaleX,
    jellyScaleY,
    opacity,
    pivotX,
    pivotY,
    scale,
  })
  const panGesture = useMenuPanGesture({
    dragStart,
    dragY,
    gap,
    isTV,
    jellyRadius,
    jellyScaleX,
    jellyScaleY,
    menuHeight,
    top: position?.top ?? 0,
    viewportHeight,
  })

  return { backdropDimStyle, menuAnimatedStyle, panGesture, startClose }
}
