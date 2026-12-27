import { type ExpandArtworkFlight } from './expandArtworkFlight'
import { getExpandArtworkPose } from './expandArtworkStage'
import {
  getContainerLocalPoseX,
  getContainerLocalPoseY,
  getContainerLocalScale,
} from './getContainerLocalPose'
import {
  type ContainerTransformChannels,
  getContainerTransformStyle,
} from './getContainerTransformStyle'

/** Per-axis container-local cover pose under the transform model. */
interface ExpandArtworkLocalPose {
  opacity: number
  radius: number
  scaleX: number
  scaleY: number
  translateX: number
  translateY: number
}

/**
 * Converts the screen-space cover pose into the static fullscreen container's
 * local coordinates: translations through the M1 local-pose helpers, visual
 * scale divided per axis (so the projected visual scale is preserved), and the
 * scalar local radius kept pre-division (the net visual scale stays uniform, so
 * the corner projects circular). The screen-space `tuckY`/`pillShift` offset is
 * added before the Y conversion so it lands at the same screen distance.
 * Worklet-safe: called directly from the cover's animated style.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Screen-space cover flight geometry.
 * @param channels - Pre-paint window geometry channels.
 * @param reducedMotion - Whether the system asks for reduced motion.
 * @param tuckScreenY - Screen-space tuck/pill-shift offset in dp.
 */
export const getExpandArtworkLocalPose = (
  progress: number,
  flight: ExpandArtworkFlight,
  channels: ContainerTransformChannels,
  reducedMotion = false,
  tuckScreenY = 0,
): ExpandArtworkLocalPose => {
  'worklet'
  const pose = getExpandArtworkPose(progress, flight, reducedMotion)
  const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = getContainerTransformStyle(
    progress,
    channels,
  )
  const screenCenterX = translateX + flight.endCenterX + pose.translateX
  const screenCenterY = translateY + flight.endCenterY + pose.translateY + tuckScreenY

  return {
    opacity: pose.opacity,
    radius: pose.radius,
    scaleX: getContainerLocalScale(pose.scale, scaleX),
    scaleY: getContainerLocalScale(pose.scale, scaleY),
    translateX: getContainerLocalPoseX(screenCenterX, translateX, scaleX, flight.endCenterX),
    translateY: getContainerLocalPoseY(screenCenterY, translateY, scaleY, flight.endCenterY),
  }
}
