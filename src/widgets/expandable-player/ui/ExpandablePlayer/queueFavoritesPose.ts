import { type QueueFlightOffset } from '../../lib/queueFlightOffset'
import { getFullscreenFavoritesRect, getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { getExpandFavoritesPose } from './expandFavoritesPose'
import { type ExpandTitleFlight } from './expandTitlePose'

/** Container-local favorites pose, including the favorites ↔ queue flight. */
interface QueueFavoritesLocalPose {
  opacity: number
  translateX: number
  translateY: number
}

/**
 * Container-local favorites pose across the expand and queue flights: the
 * expand emergence pose, then the compact queue row slot blended in over the
 * artwork window while following the queue scroll and pager column. On the
 * wide layout the queue offset skips the compact blend (weight 0) and carries
 * the panel shift, so the cluster stays on its fullscreen slot moved left with
 * the queue panel. Worklet-safe: called directly from the favorites animated
 * style.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param titleFlight - Screen-space title flight derived from the shared channels.
 * @param channels - Pre-paint window geometry channels.
 * @param reducedMotion - Whether the system asks for reduced motion.
 * @param queueFlight - Composite queue flight offset (weight + content offset + wide shift).
 * @param clipLayerOffsetY - Clip-window layer offset in dp.
 * @param wide - Wide layout: the artwork fit uses the wide cap.
 */
export const getQueueFavoritesLocalPose = (
  progress: number,
  titleFlight: ExpandTitleFlight,
  channels: ExpandFlightGeometry,
  reducedMotion: boolean,
  queueFlight: QueueFlightOffset,
  clipLayerOffsetY: number,
  wide = false,
): QueueFavoritesLocalPose => {
  'worklet'
  const expandPose = getExpandFavoritesPose(progress, titleFlight, channels, reducedMotion)
  const opacity = progress <= 0 ? 0 : expandPose.opacity
  const shiftX = queueFlight.shiftX
  if (queueFlight.weight <= 0 || progress <= 0)
    return {
      opacity,
      translateX: expandPose.translateX + shiftX,
      translateY: clipLayerOffsetY,
    }

  const channelsFullRect = getFullscreenFavoritesRect({
    fontScale: channels.fontScaleShared.value,
    fullScreenHeight: channels.fullScreenHeightShared.value,
    insetsLeft: channels.leftInsetShared.value,
    insetsRight: channels.rightInsetShared.value,
    insetsTop: channels.topInsetShared.value,
    screenWidth: channels.screenWidthShared.value,
    wide,
    wideBottomInset: channels.wideBottomInsetShared.value,
  })
  const compact = getQueueCompactSlots(channels).favorites
  const weight = queueFlight.weight
  const offsetY = queueFlight.contentY
  const restTranslateX = compact.left - channelsFullRect.left
  const restTranslateY = compact.top - channelsFullRect.top

  return {
    opacity,
    translateX: expandPose.translateX + (restTranslateX - expandPose.translateX) * weight + shiftX,
    translateY: restTranslateY * weight + offsetY + clipLayerOffsetY,
  }
}
