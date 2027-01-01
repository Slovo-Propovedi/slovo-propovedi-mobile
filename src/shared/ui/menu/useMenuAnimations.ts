import { useCallback, useEffect, useRef } from 'react'
import { useSharedValue } from 'react-native-reanimated'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { type AnchorRect } from './anchorRect'
import { type MenuPosition } from './computeMenuPosition'
import { MENU_DIM_OPACITY, MENU_ENTRANCE_START_SCALE } from './menuConstants'
import { runMenuClose } from './runMenuClose'
import { runMenuEntrance } from './runMenuEntrance'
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
  // Circle-ness of the corner morph (1 = button circle, 0 = rest). Own driver,
  // slower than `scale`, so the gooey wobble outlives the scale landing.
  const cornerS = useSharedValue(isTV ? 0 : 1)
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
    runMenuEntrance({ anchorRect, cornerS, dimOpacity, menuWidth, opacity, scale, startScale })
  }, [
    anchorRect,
    cornerS,
    dimOpacity,
    isTV,
    menuHeight,
    menuWidth,
    opacity,
    scale,
    startScale,
    visible,
  ])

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
    cornerS,
    dimOpacity,
    drag,
    menuHeight,
    menuWidth,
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
