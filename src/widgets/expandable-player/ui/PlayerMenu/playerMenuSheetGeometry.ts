import {
  type AnchorRect,
  getMenuEffectiveMaxHeight,
  MENU_GRID_HORIZONTAL_PADDING,
} from 'shared/ui/menu'
import { MENU_GAP } from './PlayerMenu.styles'

// Sheet placement above the trigger (pinned bottom), shifted by glyph inset
// minus grid padding so the grid right edge lands on the trigger glyph edge.
// The top never rises above gap + safe-area top (status bar): the height cap
// shrinks to the room above the trigger down to that line.
export const getPlayerMenuSheetGeometry = ({
  adjustedAnchor,
  anchorContentInset,
  insets,
  menuHeight,
  viewport,
}: {
  adjustedAnchor: AnchorRect | null
  anchorContentInset: number
  insets: { bottom?: number; top?: number }
  menuHeight: number
  viewport: { height: number; width: number }
}) => {
  const maxHeight = getMenuEffectiveMaxHeight(viewport, MENU_GAP, insets)
  const rightOffset = anchorContentInset - MENU_GRID_HORIZONTAL_PADDING
  if (adjustedAnchor === null) return { maxHeight, position: null, rightOffset }

  const minTop = MENU_GAP + (insets.top ?? 0)

  return {
    maxHeight: Math.min(maxHeight, Math.max(0, adjustedAnchor.y - minTop)),
    position: {
      right: viewport.width - adjustedAnchor.x - adjustedAnchor.width + rightOffset,
      top: Math.max(adjustedAnchor.y - menuHeight, minTop),
    },
    rightOffset,
  }
}
