import {
  computeJelly,
  contentRubberBandOffset,
  JELLY_RAMP_PX,
  rubberBandOffset,
} from './computeMenuAnimation'
import { MENU_PULSE_DRAG_PX, MENU_PULSE_JELLY_RAMP_RATIO } from './menuConstants'
import { runMenuSettle } from './runMenuSettle'
import { type MenuDragValues } from './useMenuDragValues'

/**
 * One damped jelly impulse toward the pressed direction — the container and
 * content follow the same rubber-band math as a drag (capped 10/18 px) while
 * the jelly deformation stops at 60% of its ramp — immediately followed by the
 * deterministic settle (one overshoot past rest, then rest).
 * @param params - Shared values to drive, resting radius and pulse size.
 * @param params.baseRadius - Resting corner radius of the menu.
 * @param params.direction - Impulse direction (`down` narrows, `up` widens).
 * @param params.drag - Shared values driven by the pulse.
 * @param params.strength - Optional impulse multiplier (1 = full pulse).
 */
export const pulseMenuJelly = ({
  baseRadius,
  direction,
  drag,
  strength = 1,
}: {
  baseRadius: number
  direction: 'down' | 'up'
  drag: MenuDragValues
  strength?: number
}): void => {
  'worklet'
  const pullPx = (direction === 'down' ? 1 : -1) * MENU_PULSE_DRAG_PX * strength
  drag.dragY.value = rubberBandOffset(pullPx)
  drag.contentY.value = contentRubberBandOffset(pullPx)
  const jelly = computeJelly({
    baseRadius,
    overDrag: JELLY_RAMP_PX * MENU_PULSE_JELLY_RAMP_RATIO * strength,
    pull: direction,
  })
  drag.jellyScaleX.value = jelly.scaleX
  drag.jellyScaleY.value = jelly.scaleY
  drag.jellyRadius.value = jelly.borderRadius
  runMenuSettle({ baseRadius, drag })
}
