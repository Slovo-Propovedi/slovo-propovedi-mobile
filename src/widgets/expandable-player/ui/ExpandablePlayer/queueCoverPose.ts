import { RADIUSES } from 'shared/ui/theme'
import { type ExpandArtworkFlight } from '../../lib/expandArtworkFlight'
import { getExpandArtworkLocalPose } from '../../lib/expandArtworkLocalPose'
import { type QueueFlightOffset } from '../../lib/queueFlightOffset'
import { getQueueCompactSlots } from '../../lib/queueMorphGeometry'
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
 * arrives exactly on the mini pill at p = 0. On the wide layout the queue
 * offset skips the compact blend (weight 0) and carries the panel shift, so
 * the cover stays on its fullscreen slot moved left with the queue panel.
 * Worklet-safe: called directly from the cover's animated style.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Screen-space cover flight geometry.
 * @param channels - Pre-paint window geometry channels.
 * @param reducedMotion - Whether the system asks for reduced motion.
 * @param tuckY - Screen-space tuck/pill-shift offset in dp.
 * @param queueFlight - Composite queue flight offset (weight + content offset + wide shift).
 */
export const getQueueCoverLocalPose = (
  progress: number,
  flight: ExpandArtworkFlight,
  channels: ExpandFlightGeometry,
  reducedMotion = false,
  tuckY = 0,
  queueFlight?: QueueFlightOffset,
): QueueCoverLocalPose => {
  'worklet'
  const base = getExpandArtworkLocalPose(progress, flight, channels, reducedMotion, tuckY)
  const shiftX = queueFlight?.shiftX ?? 0
  if (!queueFlight || queueFlight.weight <= 0 || progress <= 0)
    return {
      borderRadius: base.radius,
      scaleX: base.scaleX,
      scaleY: base.scaleY,
      translateX: base.translateX + shiftX,
      translateY: base.translateY,
    }

  const compact = getQueueCompactSlots(channels).cover
  const weight = queueFlight.weight
  const offsetY = queueFlight.contentY
  const fullSize = flight.fullSize > 0 ? flight.fullSize : 1
  const restScale = compact.size / fullSize
  const restRadius = restScale > 0 ? RADIUSES.slider / restScale : RADIUSES.slider
  const restTranslateX = compact.left + compact.size / 2 - flight.endCenterX
  const restTranslateY = compact.top + compact.size / 2 - flight.endCenterY

  return {
    borderRadius: base.radius + (restRadius - base.radius) * weight,
    scaleX: base.scaleX + (restScale - base.scaleX) * weight,
    scaleY: base.scaleY + (restScale - base.scaleY) * weight,
    translateX: base.translateX + (restTranslateX - base.translateX) * weight + shiftX,
    translateY: base.translateY + (restTranslateY - base.translateY) * weight + offsetY,
  }
}
