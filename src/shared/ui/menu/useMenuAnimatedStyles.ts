import { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'

/**
 * Animated styles of one menu surface: the container transform composes the
 * pivot-anchored entrance scale, vertical drag and jelly deformation; the
 * backdrop layer fades with its own dim opacity.
 * @param values - Shared values driven by the entrance/close/drag animations.
 * @param values.dimOpacity - Backdrop dim opacity.
 * @param values.dragY - Shared vertical drag translation of the menu.
 * @param values.jellyRadius - Shared corner radius grown by over-drag.
 * @param values.jellyScaleX - Shared horizontal squash factor.
 * @param values.jellyScaleY - Shared vertical stretch factor.
 * @param values.opacity - Menu container opacity.
 * @param values.pivotX - Anchor-to-menu-center delta on X.
 * @param values.pivotY - Anchor-to-menu-center delta on Y.
 * @param values.scale - Menu entrance scale.
 * @returns The menu container style and the backdrop dim style.
 */
export const useMenuAnimatedStyles = ({
  dimOpacity,
  dragY,
  jellyRadius,
  jellyScaleX,
  jellyScaleY,
  opacity,
  pivotX,
  pivotY,
  scale,
}: {
  dimOpacity: SharedValue<number>
  dragY: SharedValue<number>
  jellyRadius: SharedValue<number>
  jellyScaleX: SharedValue<number>
  jellyScaleY: SharedValue<number>
  opacity: SharedValue<number>
  pivotX: SharedValue<number>
  pivotY: SharedValue<number>
  scale: SharedValue<number>
}) => {
  const menuAnimatedStyle = useAnimatedStyle(() => ({
    borderRadius: jellyRadius.value,
    opacity: opacity.value,
    transform: [
      { translateX: (1 - scale.value) * pivotX.value },
      { translateY: (1 - scale.value) * pivotY.value + dragY.value },
      { scale: scale.value },
      { scaleX: jellyScaleX.value },
      { scaleY: jellyScaleY.value },
    ],
  }))
  const backdropDimStyle = useAnimatedStyle(() => ({ opacity: dimOpacity.value }))

  return { backdropDimStyle, menuAnimatedStyle }
}
