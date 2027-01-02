import { useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { useSharedValue } from 'react-native-reanimated'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { type AnchorRect } from './anchorRect'
import { canMenuJelly } from './canMenuJelly'
import { type MenuPosition } from './computeMenuPosition'
import { useMenuAnimatedStyles } from './useMenuAnimatedStyles'
import { useMenuDragValues } from './useMenuDragValues'
import { useMenuEntrance } from './useMenuEntrance'
import { useMenuJellyTriggers } from './useMenuJellyTriggers'
import { useMenuPanGesture } from './useMenuPanGesture'
import { useMenuPivot } from './useMenuPivot'
import { useMenuPointerGlow } from './useMenuPointerGlow'
import { useMenuScrollState } from './useMenuScrollState'

/**
 * Reanimated model of one dropdown menu surface: entrance (button circle ->
 * menu box shape morph), exit collapse, and pinned rubber-band drag. TV skips
 * animations.
 * @param params - Anchor/placement/viewport/open phase.
 * @param params.anchorRect - Trigger anchor rect in window coordinates.
 * @param params.gap - Gap between anchor and menu (kept for API symmetry).
 * @param params.menuHeight - Measured menu height in px.
 * @param params.menuWidth - Measured menu width in px.
 * @param params.pin - Vertically pinned box edge (`top` dropdowns, `bottom` sheet).
 * @param params.position - Computed menu placement (right/top).
 * @param params.viewportHeight - Window height in px.
 * @param params.viewportWidth - Window width in px.
 * @param params.visible - Whether the menu is mounted/visible.
 * @returns Animated styles, pan gesture, jelly pulse, surface ref and close starter.
 */
export const useMenuAnimations = ({
  anchorRect,
  gap,
  menuHeight,
  menuWidth,
  pin = 'top',
  position,
  viewportHeight,
  viewportWidth,
  visible,
}: {
  anchorRect: AnchorRect | null
  gap: number
  menuHeight: number
  menuWidth: number
  pin?: 'bottom' | 'top'
  position: MenuPosition | null
  viewportHeight: number
  viewportWidth: number
  visible: boolean
}) => {
  const isTV = isTVPlatform()
  // Shape morph progress: 0 = trigger-sized circle, 1 = measured menu box.
  const progress = useSharedValue(isTV ? 1 : 0)
  // Radius driver (1 = button circle, 0 = rest). Held at the circle through the
  // size morph, then timed to rest after it; close drives it to the circle first.
  const cornerS = useSharedValue(isTV ? 0 : 1)
  const opacity = useSharedValue(isTV ? 1 : 0)
  const drag = useMenuDragValues()
  const scroll = useMenuScrollState()
  const surfaceNodeRef = useRef<null | ViewInstance>(null)
  const { pivotX, pivotY } = useMenuPivot({
    anchorRect,
    menuHeight,
    menuWidth,
    position,
    viewportWidth,
  })
  const { isShapeSettled, startClose } = useMenuEntrance({
    cornerS,
    drag,
    isTV,
    menuHeight,
    menuWidth,
    opacity,
    progress,
    visible,
  })
  const {
    contentAnimatedStyle,
    glowAnimatedStyle,
    menuAnimatedStyle,
    menuRadiusStyle,
    menuShapeStyle,
  } = useMenuAnimatedStyles({
    anchorRect,
    cornerS,
    drag,
    menuHeight,
    menuWidth,
    opacity,
    pin,
    pivotX,
    pivotY,
    progress,
  })
  const panGesture = useMenuPanGesture({ drag, isTV, scroll })
  const canJelly = canMenuJelly({ gap, menuHeight, viewportHeight }) && !scroll.scrollable
  useMenuPointerGlow({ drag, enabled: visible && scroll.scrollable, nodeRef: surfaceNodeRef })
  const pulseMenuJelly = useMenuJellyTriggers({
    canJelly,
    drag,
    isTV,
    nodeRef: surfaceNodeRef,
    scroll,
    visible,
  })

  return {
    contentAnimatedStyle,
    glowAnimatedStyle,
    isMorphing: () => progress.value < 1,
    isShapeSettled,
    menuAnimatedStyle,
    menuRadiusStyle,
    menuShapeStyle,
    panGesture,
    pulseMenuJelly,
    scroll,
    startClose,
    surfaceNodeRef,
  }
}
