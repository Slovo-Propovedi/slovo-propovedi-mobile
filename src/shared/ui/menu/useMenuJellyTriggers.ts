import { type RefObject, useCallback } from 'react'
import { type ViewInstance } from 'react-native'
import { MENU_CORNER_RADIUS } from './menuConstants'
import { pulseMenuJelly as writeMenuPulse } from './pulseMenuJelly'
import { type MenuDragValues } from './useMenuDragValues'
import { type MenuScrollState } from './useMenuScrollState'
import { useMenuTvPulse } from './useMenuTvPulse'
import { useMenuWheel } from './useMenuWheel'

/**
 * Input sources that drive the menu jelly besides the pan gesture: the web
 * mouse wheel (continuous damped path) and TV D-pad pulses. Returns the one
 * pulse primitive shared with the web arrow-key edge pulse; it is gated by
 * `canJelly`, so scrolling menus (and every non-jelly menu) stay inert. A
 * scrolling menu still gets the wheel listener, edge-gated on its inner scroll.
 * @param params - Jelly enablement, drag shared values and composition inputs.
 * @param params.canJelly - True only when the menu fits without scrolling.
 * @param params.drag - Shared values driven by the drag/pulse.
 * @param params.isTV - True on TV, where D-pad pulses are wired.
 * @param params.nodeRef - Menu surface ref (web wheel listener attaches there).
 * @param params.scroll - Live inner-scroll state of the menu content.
 * @param params.visible - Whether the menu is open.
 * @returns Gated pulse primitive `(direction, strength?)`.
 */
export const useMenuJellyTriggers = ({
  canJelly,
  drag,
  isTV,
  nodeRef,
  scroll,
  visible,
}: {
  canJelly: boolean
  drag: MenuDragValues
  isTV: boolean
  nodeRef?: RefObject<null | ViewInstance>
  scroll: MenuScrollState
  visible: boolean
}): ((direction: 'down' | 'up', strength?: number) => void) => {
  useMenuWheel({
    drag,
    enabled: visible && (canJelly || scroll.scrollable),
    nodeRef,
    scroll: { scrollable: scroll.scrollable, scrollMax: scroll.scrollMax, scrollY: scroll.scrollY },
  })
  useMenuTvPulse({ drag, enabled: isTV && visible && canJelly })

  return useCallback(
    (direction: 'down' | 'up', strength?: number) => {
      if (!canJelly) return
      writeMenuPulse({ baseRadius: MENU_CORNER_RADIUS, direction, drag, strength })
    },
    [canJelly, drag],
  )
}
