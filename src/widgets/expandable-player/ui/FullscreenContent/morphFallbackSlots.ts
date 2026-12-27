import { getFullscreenArtworkFit } from '../../lib/fullscreenArtworkFit'
import { type MorphRect } from '../../lib/getMorphPoses'
import { compactCoverSlot } from './PlaylistInlineView.styles'

/** Static per-mode slot geometry, used until the placeholders are measured. */
export interface MorphFallbackSlots {
  cover: MorphRect
  list: MorphRect
}

/**
 * Mirrors the layout styles of both slots: the centered fitted cover square of
 * the middle area (between the header zone and the title clearance) and the
 * compact square below the top-corner chrome. Keeping this derived from the
 * same constants means the first morph frames land exactly on the real slots
 * even before `onLayout` measurements arrive.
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
  const fit = getFullscreenArtworkFit({
    insetsTop: insets.top,
    middleAreaHeight: area.height,
    width: area.width,
  })

  return {
    cover: {
      left: (area.width - fit.size) / 2,
      size: fit.size,
      top: fit.top,
    },
    list: compactCoverSlot(insets),
  }
}
