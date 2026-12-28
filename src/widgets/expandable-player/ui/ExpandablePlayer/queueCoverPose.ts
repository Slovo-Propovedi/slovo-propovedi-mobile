import { RADIUSES } from 'shared/ui/theme'
import { type ExpandArtworkFlight } from '../../lib/expandArtworkFlight'
import { getExpandArtworkLocalPose } from '../../lib/expandArtworkLocalPose'
import {
  getContainerLocalPoseX,
  getContainerLocalPoseY,
  getContainerLocalScale,
} from '../../lib/getContainerLocalPose'
import { getContainerTransformStyle } from '../../lib/getContainerTransformStyle'
import { getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import { getQueueSquareFlight } from '../../lib/queueMorphPose'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'

/** Container-local cover pose, including the cover ↔ queue flight. */
export interface QueueCoverLocalPose {
  borderRadius: number
  scaleX: number
  scaleY: number
  translateX: number
  translateY: number
}

/**
 * Container-local cover pose including the queue morph: over the artwork
 * window the cover shrinks and flies to the compact queue slot (following the
 * list scroll); the corner radius projects circular at the compact size.
 * Worklet-safe: called directly from the cover's animated style.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Screen-space cover flight geometry.
 * @param channels - Pre-paint window geometry channels.
 * @param reducedMotion - Whether the system asks for reduced motion.
 * @param tuckY - Screen-space tuck/pill-shift offset in dp.
 * @param queueProgress - Queue morph progress (0 = cover, 1 = list).
 * @param scrollY - Live queue list offset.
 */
export const getQueueCoverLocalPose = (
  progress: number,
  flight: ExpandArtworkFlight,
  channels: ExpandFlightGeometry,
  reducedMotion = false,
  tuckY = 0,
  queueProgress = 0,
  scrollY = 0,
): QueueCoverLocalPose => {
  'worklet'
  const base = getExpandArtworkLocalPose(progress, flight, channels, reducedMotion, tuckY)
  if (queueProgress <= 0)
    return {
      borderRadius: base.radius,
      scaleX: base.scaleX,
      scaleY: base.scaleY,
      translateX: base.translateX,
      translateY: base.translateY,
    }

  const [{ translateX: cx }, { translateY: cy }, { scaleX: sx }, { scaleY: sy }] =
    getContainerTransformStyle(progress, channels)
  const compact = getQueueCompactSlots(channels).cover
  const fullSquare = {
    left: flight.endCenterX - flight.fullSize / 2,
    size: flight.fullSize,
    top: flight.endCenterY - flight.fullSize / 2,
  }
  const target = getQueueSquareFlight(fullSquare, compact, queueProgress, scrollY)
  const baseCenterX = cx + sx * (flight.endCenterX + base.translateX)
  const baseCenterY = cy + sy * (flight.endCenterY + base.translateY)
  const baseSizeX = flight.fullSize * base.scaleX * sx
  const baseSizeY = flight.fullSize * base.scaleY * sy
  const targetCenterX = target.left + target.size / 2 + (baseCenterX - flight.endCenterX)
  const targetCenterY = target.top + target.size / 2 + (baseCenterY - flight.endCenterY)
  const targetSizeX = target.size + (baseSizeX - flight.fullSize)
  const targetSizeY = target.size + (baseSizeY - flight.fullSize)
  const visualScaleX = flight.fullSize > 0 ? targetSizeX / flight.fullSize : 1
  const visualScaleY = flight.fullSize > 0 ? targetSizeY / flight.fullSize : 1
  const netScale = (visualScaleX + visualScaleY) / 2

  return {
    borderRadius: netScale > 0 ? RADIUSES.slider / netScale : base.radius,
    scaleX: getContainerLocalScale(visualScaleX, sx),
    scaleY: getContainerLocalScale(visualScaleY, sy),
    translateX: getContainerLocalPoseX(targetCenterX, cx, sx, flight.endCenterX),
    translateY: getContainerLocalPoseY(targetCenterY, cy, sy, flight.endCenterY),
  }
}
