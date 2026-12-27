import { type MorphRect } from '../../lib/getMorphPoses'
import { getFullscreenArtworkSize } from './expandedLayoutStyles'
import { compactCoverSlot } from './PlaylistInlineView.styles'

/** Static per-mode slot geometry, used until the placeholders are measured. */
export interface MorphFallbackSlots {
  cover: MorphRect
  list: MorphRect
}

/**
 * Mirrors the layout styles of both slots: the centered 62% cover square of the
 * middle area and the compact square below the top-corner chrome. Keeping this
 * derived from the same constants means the first morph frames land exactly on
 * the real slots even before `onLayout` measurements arrive.
 * @param area - Measured size of the middle area.
 * @param area.width - Middle-area width.
 * @param area.height - Middle-area height.
 * @param insets - Applied safe-area insets of the fullscreen content.
 * @param insets.left - Left safe-area inset.
 * @param insets.top - Top safe-area inset.
 */
export const getMorphFallbackSlots = (
  area: { height: number; width: number },
  insets: { left: number; top: number },
): MorphFallbackSlots => {
  const coverSize = getFullscreenArtworkSize(area.width, area.height)

  return {
    cover: {
      left: (area.width - coverSize) / 2,
      size: coverSize,
      top: (area.height - coverSize) / 2,
    },
    list: compactCoverSlot(insets),
  }
}
