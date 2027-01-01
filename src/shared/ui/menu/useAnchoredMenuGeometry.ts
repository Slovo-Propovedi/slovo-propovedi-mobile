import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { type AnchorRect } from './anchorRect'
import {
  computeMenuPosition,
  getMenuEffectiveMaxHeight,
  type MenuPlacement,
  type MenuPosition,
} from './computeMenuPosition'

/**
 * Placement geometry of one anchored menu: adjusts the measured anchor into
 * the layout viewport, then computes the clamped position and height cap with
 * the system safe-area insets (top status bar / bottom inset).
 * @param params - Anchor rect, viewport, measured menu size and placement inputs.
 * @param params.anchorContentInset - Trigger glyph right inset in px.
 * @param params.anchorRect - Measured trigger rect (viewport coords).
 * @param params.gap - Gap between anchor and menu.
 * @param params.menuSize - Measured menu size.
 * @param params.menuSize.height - Measured menu height in px.
 * @param params.menuSize.width - Measured menu width in px.
 * @param params.placement - `above` or `below` side.
 * @param params.viewport - Current layout viewport with visual delta.
 * @param params.viewport.dx - Visual-to-layout horizontal viewport shift.
 * @param params.viewport.dy - Visual-to-layout vertical viewport shift.
 * @param params.viewport.height - Layout viewport height in px.
 * @param params.viewport.width - Layout viewport width in px.
 * @returns Adjusted anchor, clamped position and vertical height cap.
 */
export const useAnchoredMenuGeometry = ({
  anchorContentInset,
  anchorRect,
  gap,
  menuSize,
  placement,
  viewport,
}: {
  anchorContentInset: number
  anchorRect: AnchorRect | null
  gap: number
  menuSize: { height: number; width: number }
  placement: MenuPlacement
  viewport: { dx: number; dy: number; height: number; width: number }
}): { adjustedAnchor: AnchorRect | null; maxHeight: number; position: MenuPosition | null } => {
  const insets = useSafeAreaInsets()
  const adjustedAnchor = anchorRect
    ? { ...anchorRect, x: anchorRect.x + viewport.dx, y: anchorRect.y + viewport.dy }
    : null
  const position = adjustedAnchor
    ? computeMenuPosition(
        adjustedAnchor,
        menuSize,
        viewport,
        gap,
        placement,
        anchorContentInset,
        insets,
      )
    : null

  return {
    adjustedAnchor,
    maxHeight: getMenuEffectiveMaxHeight(viewport, gap, insets),
    position,
  }
}
