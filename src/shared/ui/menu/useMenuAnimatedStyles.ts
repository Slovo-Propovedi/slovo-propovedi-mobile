import { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import {
  getMenuTouchGlowSize,
  MENU_CORNER_RADIUS,
  MENU_ENTRANCE_CIRCLE_CAP,
  MENU_ENTRANCE_CORNER_BIG_PX,
  MENU_ENTRANCE_CORNER_SMALL_PX,
  MENU_ENTRANCE_WOBBLE_SCALE,
} from './menuConstants'
import { type MenuDragValues } from './useMenuDragValues'

/**
 * Animated styles of one menu surface: the container transform composes the
 * pivot-anchored entrance scale, vertical drag and jelly deformation; entrance
 * morphs the four corner radii from a circle (button state, menuHeight/2 capped
 * at 60) to the settled radius with a gooey alternating mid-flight bulge, plus
 * a small anti-phase cross-axis wobble. The corner morph and wobble are driven
 * by their own `cornerS` shared value (slower than `scale`) so the wobble stays
 * visible after the scale lands. The content layer slides on over-drag and
 * crossfades in late in the unfold so the trigger icon and menu items read as
 * one surface. The touch glow follows the finger; the backdrop layer fades
 * with its own dim opacity.
 * @param values - Shared values driven by the entrance/close/drag animations.
 * @param values.cornerS - Corner morph circle-ness (1 = circle start, 0 = rest).
 * @param values.dimOpacity - Backdrop dim opacity.
 * @param values.drag - Drag shared values (offset, content slide, jelly and glow).
 * @param values.menuHeight - Measured menu height (circle start radius).
 * @param values.menuWidth - Measured menu width (glow diameter = width × ratio).
 * @param values.opacity - Menu container opacity.
 * @param values.pivotX - Anchor-to-menu-center delta on X.
 * @param values.pivotY - Anchor-to-menu-center delta on Y.
 * @param values.scale - Menu entrance scale.
 * @param values.startScale - Entrance start scale (anchor width / menu width).
 * @returns Container, content layer, touch glow, radius and backdrop dim styles.
 */
export const useMenuAnimatedStyles = ({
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
}: {
  cornerS: SharedValue<number>
  dimOpacity: SharedValue<number>
  drag: MenuDragValues
  menuHeight: number
  menuWidth: number
  opacity: SharedValue<number>
  pivotX: SharedValue<number>
  pivotY: SharedValue<number>
  scale: SharedValue<number>
  startScale: SharedValue<number>
}) => {
  // Radius morph is exposed separately so consumers can apply it to the node
  // that actually paints the background (PlayerMenuSheet paints on an inner
  // content box; AnchoredMenuSurface paints on the outer surface which also
  // receives menuAnimatedStyle — both get the morph).
  const menuRadiusStyle = useAnimatedStyle(() => {
    const s = Math.min(Math.max(cornerS.value, 0), 1)
    const jellyDelta = drag.jellyRadius.value - MENU_CORNER_RADIUS
    const base =
      MENU_CORNER_RADIUS +
      (Math.min(menuHeight / 2, MENU_ENTRANCE_CIRCLE_CAP) - MENU_CORNER_RADIUS) * s
    const bulge = Math.sin(s * Math.PI)
    return {
      borderBottomLeftRadius: base + MENU_ENTRANCE_CORNER_SMALL_PX * bulge + jellyDelta,
      borderBottomRightRadius: base + MENU_ENTRANCE_CORNER_BIG_PX * bulge + jellyDelta,
      borderTopLeftRadius: base + MENU_ENTRANCE_CORNER_BIG_PX * bulge + jellyDelta,
      borderTopRightRadius: base + MENU_ENTRANCE_CORNER_SMALL_PX * bulge + jellyDelta,
    }
  })

  const menuAnimatedStyle = useAnimatedStyle(() => {
    const corner = Math.min(Math.max(cornerS.value, 0), 1)
    const wobble = Math.sin(corner * Math.PI * 2)
    const jellyDelta = drag.jellyRadius.value - MENU_CORNER_RADIUS
    const base =
      MENU_CORNER_RADIUS +
      (Math.min(menuHeight / 2, MENU_ENTRANCE_CIRCLE_CAP) - MENU_CORNER_RADIUS) * corner
    const bulge = Math.sin(corner * Math.PI)
    return {
      borderBottomLeftRadius: base + MENU_ENTRANCE_CORNER_SMALL_PX * bulge + jellyDelta,
      borderBottomRightRadius: base + MENU_ENTRANCE_CORNER_BIG_PX * bulge + jellyDelta,
      borderTopLeftRadius: base + MENU_ENTRANCE_CORNER_BIG_PX * bulge + jellyDelta,
      borderTopRightRadius: base + MENU_ENTRANCE_CORNER_SMALL_PX * bulge + jellyDelta,
      opacity: opacity.value,
      transform: [
        { translateX: (1 - scale.value) * pivotX.value },
        { translateY: (1 - scale.value) * pivotY.value + drag.dragY.value },
        { scale: scale.value },
        { scaleX: drag.jellyScaleX.value * (1 + MENU_ENTRANCE_WOBBLE_SCALE * wobble) },
        { scaleY: drag.jellyScaleY.value * (1 - MENU_ENTRANCE_WOBBLE_SCALE * wobble) },
      ],
    }
  })
  const contentAnimatedStyle = useAnimatedStyle(() => {
    // Items crossfade in late in the unfold (one-surface morph): hidden while
    // the bubble is still the button (s>~0.55), fully visible once settled.
    const denom = 1 - startScale.value || 1
    const s = Math.min(Math.max((1 - scale.value) / denom, 0), 1)
    const contentOpacity = Math.min(Math.max((0.55 - s) / 0.35, 0), 1)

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

  return {
    backdropDimStyle,
    contentAnimatedStyle,
    glowAnimatedStyle,
    menuAnimatedStyle,
    menuRadiusStyle,
  }
}
