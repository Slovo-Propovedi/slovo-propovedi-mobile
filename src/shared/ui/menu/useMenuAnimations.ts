import { useCallback, useEffect, useRef } from 'react'
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { type AnchorRect } from './anchorRect'
import { clampMenuStartScale } from './computeMenuEntrance'
import { type MenuPosition } from './computeMenuPosition'
import {
  MENU_DIM_FADE_MS,
  MENU_DIM_OPACITY,
  MENU_ENTRANCE_START_SCALE,
  MENU_ENTRANCE_START_SCALE_MAX,
  MENU_ENTRANCE_START_SCALE_MIN,
  MENU_OPEN_FADE_MS,
  MENU_OPEN_SCALE_MS,
} from './menuConstants'
import { runMenuClose } from './runMenuClose'
import { useMenuAnimatedStyles } from './useMenuAnimatedStyles'
import { useMenuDragValues } from './useMenuDragValues'
import { useMenuPanGesture } from './useMenuPanGesture'
import { useMenuPivot } from './useMenuPivot'

/**
 * Reanimated model of one dropdown menu surface: entrance (button->bubble morph),
 * exit collapse, and pinned rubber-band drag. TV skips animations.
 * @param params - Anchor/placement/viewport/open phase.
 * @param params.anchorRect - Trigger anchor rect in window coordinates.
 * @param params.gap - Gap between anchor and menu (kept for API symmetry).
 * @param params.menuHeight - Measured menu height in px.
 * @param params.menuWidth - Measured menu width in px.
 * @param params.position - Computed menu placement (right/top).
 * @param params.viewportHeight - Window height in px.
 * @param params.viewportWidth - Window width in px.
 * @param params.visible - Whether the menu is mounted/visible.
 * @returns Animated styles, pan gesture and close starter.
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
  const startScale = useSharedValue(MENU_ENTRANCE_START_SCALE)
  const scale = useSharedValue(isTV ? 1 : MENU_ENTRANCE_START_SCALE)
  const opacity = useSharedValue(isTV ? 1 : 0)
  const dimOpacity = useSharedValue(isTV ? MENU_DIM_OPACITY : 0)
  const drag = useMenuDragValues()
  const hasOpened = useRef(false)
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
    // Morph origin = trigger button: start width matches anchor width.
    const next = clampMenuStartScale(
      anchorRect?.width ?? 0,
      menuWidth,
      MENU_ENTRANCE_START_SCALE,
      MENU_ENTRANCE_START_SCALE_MIN,
      MENU_ENTRANCE_START_SCALE_MAX,
    )
    startScale.value = next
    scale.value = next
    scale.value = withTiming(1, { duration: MENU_OPEN_SCALE_MS, easing: Easing.out(Easing.cubic) })
    opacity.value = withTiming(1, { duration: MENU_OPEN_FADE_MS })
    dimOpacity.value = withTiming(MENU_DIM_OPACITY, { duration: MENU_DIM_FADE_MS })
  }, [anchorRect, dimOpacity, isTV, menuHeight, menuWidth, opacity, scale, startScale, visible])

  const startClose = useCallback(
    (done: () => void) => {
      if (isTV) {
        done()
        return
      }
      // Re-arms the entrance for a later reopen.
      hasOpened.current = false
      runMenuClose({ dimOpacity, drag, opacity, scale, startScale }, done)
    },
    [dimOpacity, drag, isTV, opacity, scale, startScale],
  )

  const {
    backdropDimStyle,
    contentAnimatedStyle,
    glowAnimatedStyle,
    menuAnimatedStyle,
    menuRadiusStyle,
  } = useMenuAnimatedStyles({
    dimOpacity,
    drag,
    menuHeight,
    opacity,
    pivotX,
    pivotY,
    scale,
    startScale,
  })
  const panGesture = useMenuPanGesture({ drag, gap, isTV, menuHeight, viewportHeight })

  return {
    backdropDimStyle,
    contentAnimatedStyle,
    glowAnimatedStyle,
    menuAnimatedStyle,
    menuRadiusStyle,
    panGesture,
    startClose,
  }
}
