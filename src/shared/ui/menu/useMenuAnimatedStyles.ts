import { useAnimatedStyle } from 'react-native-reanimated'
import { computeMenuStartDiameter } from './computeMenuEntrance'
import { getMenuTouchGlowSize, MENU_ENTRANCE_CIRCLE_CAP } from './menuConstants'
import { computeMenuCornerRadii, computeMenuShapeStyle } from './menuShapeStyle'
import { computeMenuSurfaceTransform } from './menuSurfaceTransform'
import { type MenuAnimatedStylesParams } from './useMenuAnimatedStyles.types'

/**
 * Animated styles of one menu surface: size-driven shape morph (button circle
 * -> measured menu box) with corners + gooey bulge on their own slower
 * `cornerS` driver, circle-centering translate (size keys drop at rest so
 * natural layout owns width/height), late content crossfade, touch glow and
 * backdrop dim; without an anchor it falls back to the uniform scale entrance.
 * @param values - Shared values driven by the entrance/close/drag animations.
 * @param values.anchorRect - Trigger anchor rect (button circle diameter).
 * @param values.cornerS - Corner morph circle-ness (1 = circle start, 0 = rest).
 * @param values.dimOpacity - Backdrop dim opacity.
 * @param values.drag - Drag shared values (offset, content slide, jelly, glow).
 * @param values.menuHeight - Measured menu height (morph target).
 * @param values.menuWidth - Measured menu width (morph target + glow diameter).
 * @param values.opacity - Menu container opacity.
 * @param values.pin - Vertically pinned box edge (`top` dropdowns, `bottom` sheet).
 * @param values.pivotX - Anchor-to-menu-center delta on X.
 * @param values.pivotY - Anchor-to-menu-center delta on Y.
 * @param values.progress - Shape morph progress (0 = button, 1 = menu).
 * @returns Shape, container, content, glow, radius and dim styles.
 */
export const useMenuAnimatedStyles = ({
  anchorRect,
  cornerS,
  dimOpacity,
  drag,
  menuHeight,
  menuWidth,
  opacity,
  pin = 'top',
  pivotX,
  pivotY,
  progress,
}: MenuAnimatedStylesParams) => {
  // Button-state circle diameter; 0 = unknown anchor (scale fallback).
  const diameter = computeMenuStartDiameter(anchorRect)
  const hasShape = diameter > 0 && menuWidth > 0 && menuHeight > 0
  const startRadius = hasShape ? diameter / 2 : Math.min(menuHeight / 2, MENU_ENTRANCE_CIRCLE_CAP)

  // Radius morph is exposed separately so the glass clip and rim of the node
  // that paints the background follow the same shape as the surface itself.
  const menuRadiusStyle = useAnimatedStyle(() =>
    computeMenuCornerRadii({
      corner: cornerS.value,
      jellyRadius: drag.jellyRadius.value,
      startRadius,
    }),
  )

  const menuAnimatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: computeMenuSurfaceTransform({
      corner: cornerS.value,
      diameter,
      dragY: drag.dragY.value,
      hasShape,
      jellyScaleX: drag.jellyScaleX.value,
      jellyScaleY: drag.jellyScaleY.value,
      menuHeight,
      menuWidth,
      pin,
      pivotX: pivotX.value,
      pivotY: pivotY.value,
      progress: progress.value,
    }),
  }))

  const contentAnimatedStyle = useAnimatedStyle(() => {
    // Items crossfade in late in the unfold (one-surface morph): hidden while
    // the surface is still close to the button, fully visible once settled.
    const p = Math.min(Math.max(progress.value, 0), 1)
    const contentOpacity = Math.min(Math.max((p - 0.45) / 0.35, 0), 1)

    return {
      opacity: contentOpacity,
      transform: [{ translateY: drag.contentY.value }],
    }
  })

  const glowHalf = getMenuTouchGlowSize(menuWidth) / 2
  const glowAnimatedStyle = useAnimatedStyle(() => ({
    opacity: drag.glowOpacity.value,
    transform: [
      { translateX: drag.glowX.value - glowHalf },
      { translateY: drag.glowY.value - glowHalf },
    ],
  }))
  const backdropDimStyle = useAnimatedStyle(() => ({ opacity: dimOpacity.value }))

  // Shape of the node that paints the surface: morphing width/height from the
  // button circle to the measured menu box plus the same corners.
  const menuShapeStyle = useAnimatedStyle(() =>
    computeMenuShapeStyle({
      corner: cornerS.value,
      diameter,
      hasShape,
      jellyRadius: drag.jellyRadius.value,
      menuHeight,
      menuWidth,
      progress: progress.value,
      startRadius,
    }),
  )

  return {
    backdropDimStyle,
    contentAnimatedStyle,
    glowAnimatedStyle,
    menuAnimatedStyle,
    menuRadiusStyle,
    menuShapeStyle,
  }
}
