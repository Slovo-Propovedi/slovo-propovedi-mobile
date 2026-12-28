import {
  getContainerLocalPoseX,
  getContainerLocalPoseY,
  getContainerLocalScale,
} from '../../lib/getContainerLocalPose'
import {
  type ContainerTransformChannels,
  getContainerTransformStyle,
} from '../../lib/getContainerTransformStyle'
import { type ExpandTitleFlight, getExpandTitlePose } from './expandTitlePose'

/** Per-axis container-local title pose under the transform model. */
export interface ExpandTitleLocalPose {
  clipScaleX: number
  clipScaleY: number
  contentScaleX: number
  contentScaleY: number
  translateX: number
  translateY: number
}

/**
 * Converts the screen-space title pose into the static fullscreen container's
 * local coordinates: the block translation through the M1 local-pose helpers,
 * the clip scale divided per axis (the clip's top-left origin is preserved by
 * the conversion), and the content scale kept as-is because the clip already
 * absorbs the container's axis scale — the net glyph scale is unchanged.
 * Worklet-safe: called directly from the title's animated styles.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Screen-space title flight geometry.
 * @param channels - Pre-paint window geometry channels.
 * @param reducedMotion - Whether the system asks for reduced motion.
 */
export const getLocalExpandTitlePose = (
  progress: number,
  flight: ExpandTitleFlight,
  channels: ContainerTransformChannels,
  reducedMotion = false,
): ExpandTitleLocalPose => {
  'worklet'
  const pose = getExpandTitlePose(progress, flight, reducedMotion)
  const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = getContainerTransformStyle(
    progress,
    channels,
  )
  const screenLeft = translateX + flight.fullRect.left + pose.translateX
  const screenTop = translateY + flight.fullRect.top + pose.translateY

  return {
    clipScaleX: getContainerLocalScale(pose.clipScaleX, scaleX),
    clipScaleY: getContainerLocalScale(pose.clipScaleY, scaleY),
    contentScaleX: pose.contentScaleX,
    contentScaleY: pose.contentScaleY,
    translateX: getContainerLocalPoseX(screenLeft, translateX, scaleX, flight.fullRect.left),
    translateY: getContainerLocalPoseY(screenTop, translateY, scaleY, flight.fullRect.top),
  }
}
