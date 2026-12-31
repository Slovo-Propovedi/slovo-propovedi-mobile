import { useEffect } from 'react'
import { useSharedValue } from 'react-native-reanimated'
import { type AnchorRect } from './anchorRect'
import { computeMenuPivot } from './computeMenuAnimation'
import { type MenuPosition } from './computeMenuPosition'

/**
 * Shared pivot delta (anchor center - menu center) that keeps the scaling menu
 * pinned to the anchor. Stays zero until the menu is measured and positioned.
 * @param params - Anchor rect, measured size and computed placement.
 * @param params.anchorRect - Anchor rect in viewport-corrected coordinates.
 * @param params.menuHeight - Measured menu height in px.
 * @param params.menuWidth - Measured menu width in px.
 * @param params.position - Computed top/right placement, null without an anchor.
 * @param params.viewportWidth - Layout viewport width in px.
 * @returns Shared X/Y pivot delta values.
 */
export const useMenuPivot = ({
  anchorRect,
  menuHeight,
  menuWidth,
  position,
  viewportWidth,
}: {
  anchorRect: AnchorRect | null
  menuHeight: number
  menuWidth: number
  position: MenuPosition | null
  viewportWidth: number
}) => {
  const pivotX = useSharedValue(0)
  const pivotY = useSharedValue(0)
  const pivot =
    anchorRect !== null && position !== null && menuWidth > 0
      ? computeMenuPivot({ anchorRect, menuHeight, menuWidth, position, viewportWidth })
      : null
  const hasPivot = pivot !== null
  const pivotXValue = pivot?.translateX ?? 0
  const pivotYValue = pivot?.translateY ?? 0

  useEffect(() => {
    if (!hasPivot) return
    pivotX.value = pivotXValue
    pivotY.value = pivotYValue
  }, [hasPivot, pivotX, pivotXValue, pivotY, pivotYValue])

  return { pivotX, pivotY }
}
