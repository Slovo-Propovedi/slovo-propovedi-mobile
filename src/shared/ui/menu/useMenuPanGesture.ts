import { useMemo } from 'react'
import { Platform } from 'react-native'
import { canMenuJelly } from './canMenuJelly'
import { createMenuPanGesture } from './createMenuPanGesture'
import { MENU_CORNER_RADIUS } from './menuConstants'
import { type MenuDragValues } from './useMenuDragValues'

/**
 * Memoized vertical drag gesture of the open menu. The gesture drags only
 * while the menu fits without internal scrolling; a scrolling long menu keeps
 * the native scroll (no pan/scroll competition) and on native keeps the pan in
 * touch-only manual-activation mode so the glow still follows the finger (web
 * uses the DOM pointer listener instead). Drag is pinned iOS-style: every
 * movement is rubber-band from rest (no free 1:1 travel), capped and settled by
 * the deterministic single-overshoot settle in createMenuPanGesture.
 * @param params - Drag shared values, menu geometry and platform flags.
 * @param params.drag - Shared values driven by the drag.
 * @param params.gap - Margin kept from the window edges.
 * @param params.isTV - True on TV, where gestures are skipped.
 * @param params.menuHeight - Measured menu height in px.
 * @param params.viewportHeight - Layout viewport height in px.
 * @returns The pan gesture to attach over the menu container.
 */
export const useMenuPanGesture = ({
  drag,
  gap,
  isTV,
  menuHeight,
  viewportHeight,
}: {
  drag: MenuDragValues
  gap: number
  isTV: boolean
  menuHeight: number
  viewportHeight: number
}) =>
  useMemo(() => {
    // Scrolling menus keep native scroll; non-scrolling menus always drag.
    const canDrag = !isTV && canMenuJelly({ gap, menuHeight, viewportHeight })
    // Web scrollable menus keep the gesture disabled (an enabled RNGH web
    // handler sets touch-action: none and would block native touch scroll);
    // the DOM pointer listener covers their glow.
    const touchOnly = !isTV && !canDrag && Platform.OS !== 'web'

    return createMenuPanGesture({ baseRadius: MENU_CORNER_RADIUS, canDrag, drag, touchOnly })
  }, [drag, gap, isTV, menuHeight, viewportHeight])
