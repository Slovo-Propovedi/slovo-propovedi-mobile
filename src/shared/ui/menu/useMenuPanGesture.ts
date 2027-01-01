import { useMemo } from 'react'
import { Platform } from 'react-native'
import { useSharedValue } from 'react-native-reanimated'
import { createMenuPanGesture } from './createMenuPanGesture'
import { MENU_CORNER_RADIUS } from './menuConstants'
import { type MenuDragValues } from './useMenuDragValues'
import { type MenuScrollState } from './useMenuScrollState'

/**
 * Memoized vertical drag gesture of the open menu. A menu whose content fits
 * without internal scrolling drags immediately; a menu with an internal
 * ScrollView keeps the native scroll and gets the edge-gated pan on native (the
 * pan fails on the first in-range movement and claims the drag only when the
 * scroll sits at an edge and the finger pulls past it). Web scrollable menus
 * keep the gesture disabled so RNGH leaves touch-action untouched and the
 * native touch scroll never waits on the pan. Drag is pinned iOS-style: every
 * movement is rubber-band from rest (no free 1:1 travel), capped and settled by
 * the deterministic single-overshoot settle in createMenuPanGesture.
 * @param params - Drag shared values, platform flag and live scroll state.
 * @param params.drag - Shared values driven by the drag.
 * @param params.isTV - True on TV, where gestures are skipped.
 * @param params.scroll - Live inner-scroll state of the menu content.
 * @returns The gesture to attach over the menu container.
 */
export const useMenuPanGesture = ({
  drag,
  isTV,
  scroll,
}: {
  drag: MenuDragValues
  isTV: boolean
  scroll: MenuScrollState
}) => {
  const touchStartY = useSharedValue(0)
  const gateResolved = useSharedValue(false)

  return useMemo(() => {
    const nativeScroll = scroll.scrollable && !isTV && Platform.OS !== 'web'
    if (nativeScroll)
      return createMenuPanGesture({
        baseRadius: MENU_CORNER_RADIUS,
        canDrag: false,
        drag,
        scrollGate: {
          gateResolved,
          scrollMax: scroll.scrollMax,
          scrollY: scroll.scrollY,
          touchStartY,
        },
      })

    // Scrolling menus keep native scroll; non-scrolling menus always drag.
    const canDrag = !isTV && !scroll.scrollable

    return createMenuPanGesture({ baseRadius: MENU_CORNER_RADIUS, canDrag, drag })
  }, [drag, gateResolved, isTV, scroll.scrollable, scroll.scrollMax, scroll.scrollY, touchStartY])
}
