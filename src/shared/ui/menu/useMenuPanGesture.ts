import { useMemo } from 'react'
import { computeMenuDragLimits } from './computeMenuAnimation'
import { createMenuPanGesture } from './createMenuPanGesture'
import { MENU_CORNER_RADIUS } from './menuConstants'
import { type MenuDragValues } from './useMenuDragValues'

/**
 * Memoized vertical drag gesture of the open menu. The gesture only exists
 * while the menu fits without internal scrolling; a scrolling long menu keeps
 * the native scroll instead (no pan/scroll competition). Free travel up and
 * down comes from `computeMenuDragLimits` — symmetric edge gaps — and the
 * rubber-band cap plus settle spring apply equally in both directions.
 * @param params - Drag shared values, menu geometry and platform flags.
 * @param params.drag - Shared values driven by the drag.
 * @param params.gap - Margin kept from the window edges.
 * @param params.isTV - True on TV, where gestures are skipped.
 * @param params.menuHeight - Measured menu height in px.
 * @param params.top - Computed menu top position in px.
 * @param params.viewportHeight - Layout viewport height in px.
 * @returns The pan gesture to attach over the menu container.
 */
export const useMenuPanGesture = ({
  drag,
  gap,
  isTV,
  menuHeight,
  top,
  viewportHeight,
}: {
  drag: MenuDragValues
  gap: number
  isTV: boolean
  menuHeight: number
  top: number
  viewportHeight: number
}) => {
  const canDrag = !isTV && menuHeight > 0 && menuHeight < viewportHeight - 2 * gap
  const { downLimit, upLimit } = computeMenuDragLimits({ gap, menuHeight, top, viewportHeight })

  return useMemo(
    () =>
      createMenuPanGesture({ baseRadius: MENU_CORNER_RADIUS, canDrag, downLimit, drag, upLimit }),
    [canDrag, downLimit, drag, upLimit],
  )
}
