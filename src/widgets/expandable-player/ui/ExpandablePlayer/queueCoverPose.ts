import { RADIUSES } from 'shared/ui/theme'
import { type ExpandArtworkFlight } from '../../lib/expandArtworkFlight'
import { getExpandArtworkLocalPose } from '../../lib/expandArtworkLocalPose'
import { getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import { getQueueLayerOffsetY, getQueueMorphWeight } from '../../lib/queueMorphPose'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'

/** Container-local cover pose, including the cover ↔ queue flight. */
interface QueueCoverLocalPose {
  borderRadius: number
  scaleX: number
  scaleY: number
  translateX: number
  translateY: number
}

/**
 * Container-local cover pose including the queue morph: the flight is blended
 * in container-local space and attenuated by the expand progress, so at p = 1
 * it lands on the compact queue slot (following the list scroll and pager
 * column) while an overlapping player collapse fades the queue term out and
 * arrives exactly on the mini pill at p = 0. Worklet-safe: called directly from
 * the cover's animated style.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Screen-space cover flight geometry.
 * @param channels - Pre-paint window geometry channels.
 * @param reducedMotion - Whether the system asks for reduced motion.
 * @param tuckY - Screen-space tuck/pill-shift offset in dp.
 * @param queueProgress - Queue morph progress (0 = cover, 1 = list).
 * @param scrollY - Live queue list offset.
 * @param pagerProgress - Queue pager progress (0 = queue page, 1 = history page).
 * @param pagerPageHeight - Measured pager page height in dp.
 */
export const getQueueCoverLocalPose = (
  progress: number,
  flight: ExpandArtworkFlight,
  channels: ExpandFlightGeometry,
  reducedMotion = false,
  tuckY = 0,
  queueProgress = 0,
  scrollY = 0,
  pagerProgress = 0,
  pagerPageHeight = 0,
): QueueCoverLocalPose => {
  'worklet'
  const base = getExpandArtworkLocalPose(progress, flight, channels, reducedMotion, tuckY)
  if (queueProgress <= 0 || progress <= 0)
    return {
      borderRadius: base.radius,
      scaleX: base.scaleX,
      scaleY: base.scaleY,
      translateX: base.translateX,
      translateY: base.translateY,
    }

  const compact = getQueueCompactSlots(channels).cover
  const weight = getQueueMorphWeight(queueProgress, progress)
  const offsetY = getQueueLayerOffsetY(
    scrollY,
    pagerProgress,
    pagerPageHeight,
    queueProgress,
    progress,
  )
  const fullSize = flight.fullSize > 0 ? flight.fullSize : 1
  const restScale = compact.size / fullSize
  const restRadius = restScale > 0 ? RADIUSES.slider / restScale : RADIUSES.slider
  const restTranslateX = compact.left + compact.size / 2 - flight.endCenterX
  const restTranslateY = compact.top + compact.size / 2 - flight.endCenterY

  return {
    borderRadius: base.radius + (restRadius - base.radius) * weight,
    scaleX: base.scaleX + (restScale - base.scaleX) * weight,
    scaleY: base.scaleY + (restScale - base.scaleY) * weight,
    translateX: base.translateX + (restTranslateX - base.translateX) * weight,
    translateY: base.translateY + (restTranslateY - base.translateY) * weight + offsetY,
  }
}
