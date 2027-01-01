import { computeJelly, contentRubberBandOffset, rubberBandOffset } from './computeMenuAnimation'
import { type MenuDragValues } from './useMenuDragValues'

/**
 * Writes the two-layer rubber-band drag path from a raw vertical pull: the
 * container offset and content slide are damped to 30% (capped at 10/30 px)
 * and the jelly deformation follows the same over-drag with the width sign
 * from the pull direction (down narrows, up widens).
 * @param params - Shared values to write, resting radius and raw pull in px.
 * @param params.baseRadius - Resting corner radius of the menu.
 * @param params.drag - Shared values driven by the drag.
 * @param params.raw - Raw vertical pull in px (positive = pull down).
 */
export const applyMenuDragPath = ({
  baseRadius,
  drag,
  raw,
}: {
  baseRadius: number
  drag: MenuDragValues
  raw: number
}): void => {
  'worklet'
  const pull = raw < 0 ? 'up' : 'down'
  drag.dragY.value = rubberBandOffset(raw)
  drag.contentY.value = contentRubberBandOffset(raw)
  const jelly = computeJelly({ baseRadius, overDrag: Math.abs(raw), pull })
  drag.jellyScaleX.value = jelly.scaleX
  drag.jellyScaleY.value = jelly.scaleY
  drag.jellyRadius.value = jelly.borderRadius
}
