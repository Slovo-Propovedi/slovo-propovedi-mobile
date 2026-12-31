import { useMemo } from 'react'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { MENU_CORNER_RADIUS } from './menuConstants'

export interface MenuDragValues {
  contentY: SharedValue<number>
  dragStart: SharedValue<number>
  dragY: SharedValue<number>
  glowOpacity: SharedValue<number>
  glowX: SharedValue<number>
  glowY: SharedValue<number>
  jellyRadius: SharedValue<number>
  jellyScaleX: SharedValue<number>
  jellyScaleY: SharedValue<number>
}

/**
 * Stable bundle of the drag shared values: container offset, content slide,
 * jelly deformation and the touch glow. One memoized object so gesture and
 * style worklets capture a single reference.
 * @returns Drag shared values bundle.
 */
export const useMenuDragValues = (): MenuDragValues => {
  const contentY = useSharedValue(0)
  const dragStart = useSharedValue(0)
  const dragY = useSharedValue(0)
  const glowOpacity = useSharedValue(0)
  const glowX = useSharedValue(0)
  const glowY = useSharedValue(0)
  const jellyRadius = useSharedValue(MENU_CORNER_RADIUS)
  const jellyScaleX = useSharedValue(1)
  const jellyScaleY = useSharedValue(1)

  return useMemo(
    () => ({
      contentY,
      dragStart,
      dragY,
      glowOpacity,
      glowX,
      glowY,
      jellyRadius,
      jellyScaleX,
      jellyScaleY,
    }),
    [contentY, dragStart, dragY, glowOpacity, glowX, glowY, jellyRadius, jellyScaleX, jellyScaleY],
  )
}
