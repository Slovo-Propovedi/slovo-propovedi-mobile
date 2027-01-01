import { MENU_CONTENT_ENTER_PARALLAX } from './menuConstants'

/**
 * Content entrance offset along the menu's dominant axis only: the content
 * starts displaced toward the anchor by the anchor-to-menu-centre delta on the
 * larger axis (vertical when |dy| ≥ |dx|, horizontal otherwise), so an
 * above-menu whose anchor sits far to the side still enters vertically instead
 * of sliding in diagonally. Scales by (1 − progress) and the parallax factor,
 * settling to zero with the surface morph.
 * @param anchorCenter - Anchor centre point in window coordinates.
 * @param anchorCenter.x - Anchor centre X in window coordinates.
 * @param anchorCenter.y - Anchor centre Y in window coordinates.
 * @param menuCenter - Menu centre point in window coordinates.
 * @param menuCenter.x - Menu centre X in window coordinates.
 * @param menuCenter.y - Menu centre Y in window coordinates.
 * @param progress - Shape morph progress in [0, 1] (0 = button, 1 = rest).
 * @returns Translate offset of the content.
 */
export const computeContentEnterOffset = (
  anchorCenter: { x: number; y: number },
  menuCenter: { x: number; y: number },
  progress: number,
): { translateX: number; translateY: number } => {
  'worklet'
  const remaining = Math.min(Math.max(1 - progress, 0), 1) * MENU_CONTENT_ENTER_PARALLAX
  const dx = anchorCenter.x - menuCenter.x
  const dy = anchorCenter.y - menuCenter.y
  if (Math.abs(dy) >= Math.abs(dx)) return { translateX: 0, translateY: dy * remaining || 0 }
  return { translateX: dx * remaining || 0, translateY: 0 }
}
