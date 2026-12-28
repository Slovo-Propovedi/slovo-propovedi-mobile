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
import { blendPillGroupValue, getPillGroupReveal } from './pillGroupPose'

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
 * local coordinates. The cover stays locked to the pill row group for the
 * first slice of the flight and blends into its solo sheet-riding arc after
 * that, so it never trails the pill title/transport near the pill. The
 * screen-space `tuckY`/`pillShift` offset is added before the Y conversion so
 * it lands at the same screen distance. Worklet-safe: called directly from the
 * cover's animated style.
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
  const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = getContainerTransformStyle(
    progress,
    channels,
  )
  const soloPose = getExpandArtworkPose(progress, flight, reducedMotion)
  const restPose = getExpandArtworkPose(0, flight, reducedMotion)
  const reveal = reducedMotion ? 1 : getPillGroupReveal(progress)
  const soloScreenX = translateX + flight.endCenterX + soloPose.translateX
  const soloScreenY = translateY + flight.endCenterY + soloPose.translateY
  const restScreenX = flight.sheetLeft + flight.endCenterX + restPose.translateX
  const restScreenY = flight.sheetTop + flight.endCenterY + restPose.translateY
  const screenCenterX = blendPillGroupValue(restScreenX, soloScreenX, reveal)
  const screenCenterY = blendPillGroupValue(restScreenY, soloScreenY, reveal) + tuckScreenY
  const scale = blendPillGroupValue(restPose.scale, soloPose.scale, reveal)
  const radius = blendPillGroupValue(restPose.radius, soloPose.radius, reveal)

  return {
    opacity: soloPose.opacity,
    radius,
    scaleX: getContainerLocalScale(scale, scaleX),
    scaleY: getContainerLocalScale(scale, scaleY),
    translateX: getContainerLocalPoseX(screenCenterX, translateX, scaleX, flight.endCenterX),
    translateY: getContainerLocalPoseY(screenCenterY, translateY, scaleY, flight.endCenterY),
  }
}
