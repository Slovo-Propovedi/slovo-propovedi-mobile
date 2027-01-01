import { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import {
  MENU_CORNER_RADIUS,
  MENU_ENTRANCE_CORNER_BIG_PX,
  MENU_ENTRANCE_CORNER_SMALL_PX,
  MENU_ENTRANCE_START_SCALE,
  MENU_ENTRANCE_WOBBLE_SCALE,
  MENU_TOUCH_GLOW_SIZE,
} from './menuConstants'
import { type MenuDragValues } from './useMenuDragValues'

/**
 * Animated styles of one menu surface: the container transform composes the
 * pivot-anchored entrance scale, vertical drag and jelly deformation; entrance
 * also morphs the four corner radii (gooey alternating bulge) and adds a small
 * anti-phase cross-axis wobble, all driven by `scale` (no extra shared values).
 * The content layer slides on over-drag; the touch glow follows the finger; the
 * backdrop layer fades with its own dim opacity.
 * @param values - Shared values driven by the entrance/close/drag animations.
 * @param values.dimOpacity - Backdrop dim opacity.
 * @param values.drag - Drag shared values (offset, content slide, jelly and glow).
 * @param values.opacity - Menu container opacity.
 * @param values.pivotX - Anchor-to-menu-center delta on X.
 * @param values.pivotY - Anchor-to-menu-center delta on Y.
 * @param values.scale - Menu entrance scale.
 * @returns Container, content layer, touch glow, radius and backdrop dim styles.
 */
export const useMenuAnimatedStyles = ({
  dimOpacity,
  drag,
  opacity,
  pivotX,
  pivotY,
  scale,
}: {
  dimOpacity: SharedValue<number>
  drag: MenuDragValues
  opacity: SharedValue<number>
  pivotX: SharedValue<number>
  pivotY: SharedValue<number>
  scale: SharedValue<number>
}) => {
  // Radius morph is exposed separately so consumers can apply it to the node
  // that actually paints the background (PlayerMenuSheet paints on an inner
  // content box; AnchoredMenuSurface paints on the outer surface which also
  // receives menuAnimatedStyle — both get the morph).
  const menuRadiusStyle = useAnimatedStyle(() => {
    // s=1 at entrance start (scale=0.2), s=0 at rest (scale=1) — gooey only
    // while opening/closing, never at rest.
    const s = Math.min(Math.max((1 - scale.value) / (1 - MENU_ENTRANCE_START_SCALE), 0), 1)
    // Jelly drag radius grows from MENU_CORNER_RADIUS; add its delta on top of
    // the droplet morph so drag-jelly and entrance morph both render.
    const jellyDelta = drag.jellyRadius.value - MENU_CORNER_RADIUS

    return {
      // Four long-form corners only (no shorthand) — RNW expands `borderRadius`
      // into long-forms, so mixing shorthand+long-forms in one animated object
      // is ambiguous; long-forms here override the static style at every s.
      borderBottomLeftRadius: MENU_CORNER_RADIUS + MENU_ENTRANCE_CORNER_SMALL_PX * s + jellyDelta,
      borderBottomRightRadius: MENU_CORNER_RADIUS + MENU_ENTRANCE_CORNER_BIG_PX * s + jellyDelta,
      borderTopLeftRadius: MENU_CORNER_RADIUS + MENU_ENTRANCE_CORNER_BIG_PX * s + jellyDelta,
      borderTopRightRadius: MENU_CORNER_RADIUS + MENU_ENTRANCE_CORNER_SMALL_PX * s + jellyDelta,
    }
  })

  const menuAnimatedStyle = useAnimatedStyle(() => {
    const s = Math.min(Math.max((1 - scale.value) / (1 - MENU_ENTRANCE_START_SCALE), 0), 1)
    const wobble = Math.sin(s * Math.PI * 2)
    const jellyDelta = drag.jellyRadius.value - MENU_CORNER_RADIUS

    return {
      borderBottomLeftRadius: MENU_CORNER_RADIUS + MENU_ENTRANCE_CORNER_SMALL_PX * s + jellyDelta,
      borderBottomRightRadius: MENU_CORNER_RADIUS + MENU_ENTRANCE_CORNER_BIG_PX * s + jellyDelta,
      borderTopLeftRadius: MENU_CORNER_RADIUS + MENU_ENTRANCE_CORNER_BIG_PX * s + jellyDelta,
      borderTopRightRadius: MENU_CORNER_RADIUS + MENU_ENTRANCE_CORNER_SMALL_PX * s + jellyDelta,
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
  const contentAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: drag.contentY.value }],
  }))
  const glowAnimatedStyle = useAnimatedStyle(() => ({
    opacity: drag.glowOpacity.value,
    transform: [
      { translateX: drag.glowX.value - MENU_TOUCH_GLOW_SIZE / 2 },
      { translateY: drag.glowY.value - MENU_TOUCH_GLOW_SIZE / 2 },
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
