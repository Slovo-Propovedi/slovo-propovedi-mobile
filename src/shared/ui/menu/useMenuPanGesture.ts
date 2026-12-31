import { useMemo } from 'react'
import { type SharedValue } from 'react-native-reanimated'
import { createMenuPanGesture } from './createMenuPanGesture'
import { MENU_CORNER_RADIUS } from './menuConstants'

/**
 * Memoized vertical drag gesture of the open menu. The gesture only exists
 * while the menu fits without internal scrolling; a scrolling long menu keeps
 * the native scroll instead (no pan/scroll competition).
 * @param params - Drag shared values, menu geometry and platform flags.
 * @param params.dragStart - Shared value holding the gesture start offset.
 * @param params.dragY - Shared vertical drag translation of the menu.
 * @param params.gap - Margin kept from the window edges.
 * @param params.isTV - True on TV, where gestures are skipped.
 * @param params.jellyRadius - Shared corner radius grown by over-drag.
 * @param params.jellyScaleX - Shared horizontal squash factor.
 * @param params.jellyScaleY - Shared vertical stretch factor.
 * @param params.menuHeight - Measured menu height in px.
 * @param params.top - Computed menu top position in px.
 * @param params.viewportHeight - Layout viewport height in px.
 * @returns The pan gesture to attach over the menu container.
 */
export const useMenuPanGesture = ({
  dragStart,
  dragY,
  gap,
  isTV,
  jellyRadius,
  jellyScaleX,
  jellyScaleY,
  menuHeight,
  top,
  viewportHeight,
}: {
  dragStart: SharedValue<number>
  dragY: SharedValue<number>
  gap: number
  isTV: boolean
  jellyRadius: SharedValue<number>
  jellyScaleX: SharedValue<number>
  jellyScaleY: SharedValue<number>
  menuHeight: number
  top: number
  viewportHeight: number
}) => {
  const canDrag = !isTV && menuHeight > 0 && menuHeight < viewportHeight - 2 * gap

  return useMemo(
    () =>
      createMenuPanGesture({
        baseRadius: MENU_CORNER_RADIUS,
        canDrag,
        downLimit: Math.max(0, viewportHeight - top - menuHeight - gap),
        dragStart,
        dragY,
        jellyRadius,
        jellyScaleX,
        jellyScaleY,
        upLimit: Math.max(0, top - gap),
      }),
    [
      canDrag,
      dragStart,
      dragY,
      gap,
      jellyRadius,
      jellyScaleX,
      jellyScaleY,
      menuHeight,
      top,
      viewportHeight,
    ],
  )
}
