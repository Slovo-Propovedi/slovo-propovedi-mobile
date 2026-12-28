import { FONT_SIZES } from 'shared/ui/theme'
import { getContainerLocalPoseX, getContainerLocalPoseY } from '../../lib/getContainerLocalPose'
import { getContainerTransformStyle } from '../../lib/getContainerTransformStyle'
import { getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import { getQueueMorphWindowProgress } from '../../lib/queueMorphPose'
import { FULLSCREEN_TRACK_FONT_SIZE } from '../../lib/trackTextMetrics'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { type ExpandTitleLocalPose, getLocalExpandTitlePose } from './expandTitleLocalPose'
import { type ExpandTitleFlight } from './expandTitlePose'

const clampProgress = (value: number): number => {
  'worklet'
  return Math.min(Math.max(value, 0), 1)
}

/**
 * Container-local title pose including the queue morph: from the fullscreen
 * title slot the block travels to the compact queue row slot over the artwork
 * window while its glyphs shrink uniformly to the compact font size. The queue
 * scroll term follows the morph progress, so the landed title scrolls with the
 * list. Worklet-safe: called directly from the title animated styles.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Screen-space title flight geometry.
 * @param channels - Pre-paint window geometry channels.
 * @param reducedMotion - Whether the system asks for reduced motion.
 * @param queueProgress - Queue morph progress (0 = cover, 1 = list).
 * @param scrollY - Live queue list offset.
 */
export const getLocalQueueTitlePose = (
  progress: number,
  flight: ExpandTitleFlight,
  channels: ExpandFlightGeometry,
  reducedMotion = false,
  queueProgress = 0,
  scrollY = 0,
): ExpandTitleLocalPose => {
  'worklet'
  const base = getLocalExpandTitlePose(progress, flight, channels, reducedMotion)
  if (queueProgress <= 0) return base

  const full = flight.fullRect
  const compact = getQueueCompactSlots(channels).title
  const [{ translateX: containerX }, { translateY: containerY }, { scaleX }, { scaleY }] =
    getContainerTransformStyle(progress, channels)
  const t = getQueueMorphWindowProgress(queueProgress)
  const scrollOffset = scrollY * clampProgress(queueProgress)
  const compactGlyph = FONT_SIZES.lg / FULLSCREEN_TRACK_FONT_SIZE

  if (t >= 1) {
    const clipScaleX = compact.width / (full.width * scaleX)
    const clipScaleY = compact.height / (full.height * scaleY)

    return {
      clipScaleX,
      clipScaleY,
      contentScaleX: compactGlyph / (scaleX * clipScaleX),
      contentScaleY: compactGlyph / (scaleY * clipScaleY),
      translateX: getContainerLocalPoseX(compact.left, containerX, scaleX, full.left),
      translateY: getContainerLocalPoseY(compact.top - scrollOffset, containerY, scaleY, full.top),
    }
  }

  const baseScreenLeft = containerX + scaleX * (full.left + base.translateX)
  const baseScreenTop = containerY + scaleY * (full.top + base.translateY)
  const baseScreenWidth = full.width * base.clipScaleX * scaleX
  const baseScreenHeight = full.height * base.clipScaleY * scaleY
  const baseGlyphX = scaleX * base.clipScaleX * base.contentScaleX
  const baseGlyphY = scaleY * base.clipScaleY * base.contentScaleY
  const targetWidth = baseScreenWidth + (compact.width - baseScreenWidth) * t
  const targetHeight = baseScreenHeight + (compact.height - baseScreenHeight) * t
  const clipScaleX = targetWidth / (full.width * scaleX)
  const clipScaleY = targetHeight / (full.height * scaleY)
  const glyphX = baseGlyphX + (compactGlyph - baseGlyphX) * t
  const glyphY = baseGlyphY + (compactGlyph - baseGlyphY) * t

  return {
    clipScaleX,
    clipScaleY,
    contentScaleX: glyphX / (scaleX * clipScaleX),
    contentScaleY: glyphY / (scaleY * clipScaleY),
    translateX: getContainerLocalPoseX(
      baseScreenLeft + (compact.left - baseScreenLeft) * t,
      containerX,
      scaleX,
      full.left,
    ),
    translateY: getContainerLocalPoseY(
      baseScreenTop + (compact.top - baseScreenTop) * t - scrollOffset,
      containerY,
      scaleY,
      full.top,
    ),
  }
}
