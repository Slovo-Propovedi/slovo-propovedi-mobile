import { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { MENU_TOUCH_GLOW_SIZE } from './menuConstants'
import { type MenuDragValues } from './useMenuDragValues'

/**
 * Animated styles of one menu surface: the container transform composes the
 * pivot-anchored entrance scale, vertical drag and jelly deformation; the
 * content layer slides on over-drag; the touch glow follows the finger; the
 * backdrop layer fades with its own dim opacity.
 * @param values - Shared values driven by the entrance/close/drag animations.
 * @param values.dimOpacity - Backdrop dim opacity.
 * @param values.drag - Drag shared values (offset, content slide, jelly and glow).
 * @param values.opacity - Menu container opacity.
 * @param values.pivotX - Anchor-to-menu-center delta on X.
 * @param values.pivotY - Anchor-to-menu-center delta on Y.
 * @param values.scale - Menu entrance scale.
 * @returns Container, content layer, touch glow and backdrop dim styles.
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
  const menuAnimatedStyle = useAnimatedStyle(() => ({
    borderRadius: drag.jellyRadius.value,
    opacity: opacity.value,
    transform: [
      { translateX: (1 - scale.value) * pivotX.value },
      { translateY: (1 - scale.value) * pivotY.value + drag.dragY.value },
      { scale: scale.value },
      { scaleX: drag.jellyScaleX.value },
      { scaleY: drag.jellyScaleY.value },
    ],
  }))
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

  return { backdropDimStyle, contentAnimatedStyle, glowAnimatedStyle, menuAnimatedStyle }
}
