import { FONT_SIZES } from 'shared/ui/theme'
import { getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import { getQueueLayerOffsetY, getQueueMorphWeight } from '../../lib/queueMorphPose'
import { FULLSCREEN_TRACK_FONT_SIZE } from '../../lib/trackTextMetrics'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { type ExpandTitleLocalPose, getLocalExpandTitlePose } from './expandTitleLocalPose'
import { type ExpandTitleFlight } from './expandTitlePose'

const ratio = (part: number, whole: number): number => {
  'worklet'
  return whole > 0 ? part / whole : 1
}

/**
 * Container-local title pose including the queue morph: the fullscreen frame →
 * compact slot pose is blended in container-local space and attenuated by the
 * expand progress, so an overlapping player collapse fades the queue term out
 * and arrives exactly on the mini title slot. Glyphs keep one uniform scale
 * across the window. Worklet-safe: called directly from the title animated
 * styles.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Screen-space title flight geometry.
 * @param channels - Pre-paint window geometry channels.
 * @param reducedMotion - Whether the system asks for reduced motion.
 * @param queueProgress - Queue morph progress (0 = cover, 1 = list).
 * @param scrollY - Live queue list offset.
 * @param pagerProgress - Queue pager progress (0 = queue page, 1 = history page).
 * @param pagerPageHeight - Measured pager page height in dp.
 */
export const getLocalQueueTitlePose = (
  progress: number,
  flight: ExpandTitleFlight,
  channels: ExpandFlightGeometry,
  reducedMotion = false,
  queueProgress = 0,
  scrollY = 0,
  pagerProgress = 0,
  pagerPageHeight = 0,
): ExpandTitleLocalPose => {
  'worklet'
  const base = getLocalExpandTitlePose(progress, flight, channels, reducedMotion)
  if (queueProgress <= 0 || progress <= 0) return base

  const weight = getQueueMorphWeight(queueProgress, progress)
  if (weight <= 0) return base

  const full = flight.fullRect
  const compact = getQueueCompactSlots(channels).title
  const offsetY = getQueueLayerOffsetY(
    scrollY,
    pagerProgress,
    pagerPageHeight,
    queueProgress,
    progress,
  )
  const compactGlyph = FONT_SIZES.lg / FULLSCREEN_TRACK_FONT_SIZE
  const restClipX = ratio(compact.width, full.width)
  const restClipY = ratio(compact.height, full.height)
  const baseGlyphX = base.clipScaleX * base.contentScaleX
  const baseGlyphY = base.clipScaleY * base.contentScaleY
  const clipScaleX = base.clipScaleX + (restClipX - base.clipScaleX) * weight
  const clipScaleY = base.clipScaleY + (restClipY - base.clipScaleY) * weight
  const glyphX = baseGlyphX + (compactGlyph - baseGlyphX) * weight
  const glyphY = baseGlyphY + (compactGlyph - baseGlyphY) * weight
  const restTranslateX = compact.left - full.left
  const restTranslateY = compact.top - full.top

  return {
    clipScaleX,
    clipScaleY,
    contentScaleX: ratio(glyphX, clipScaleX),
    contentScaleY: ratio(glyphY, clipScaleY),
    translateX: base.translateX + (restTranslateX - base.translateX) * weight,
    translateY: base.translateY + (restTranslateY - base.translateY) * weight + offsetY,
  }
}
