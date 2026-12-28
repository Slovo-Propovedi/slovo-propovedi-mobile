import {
  getContainerLocalPoseX,
  getContainerLocalPoseY,
  getContainerLocalScale,
} from '../../lib/getContainerLocalPose'
import {
  type ContainerTransformChannels,
  getContainerTransformStyle,
} from '../../lib/getContainerTransformStyle'
import { blendPillGroupValue, getPillGroupReveal } from '../../lib/pillGroupPose'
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

const ratio = (part: number, whole: number): number => {
  'worklet'
  return whole > 0 ? part / whole : 1
}

/**
 * Converts the screen-space title pose into the static fullscreen container's
 * local coordinates. The title stays locked to the pill row group for the
 * first slice of the flight and blends into its solo full-flight ease after
 * that, so it moves with the cover and transport near the pill. The optional
 * tuck/pill-shift offset is applied in screen space before the Y conversion.
 * Worklet-safe: called directly from the title's animated styles.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Screen-space title flight geometry.
 * @param channels - Pre-paint window geometry channels.
 * @param reducedMotion - Whether the system asks for reduced motion.
 * @param tuckScreenY - Screen-space tuck/pill-shift offset in dp.
 */
export const getLocalExpandTitlePose = (
  progress: number,
  flight: ExpandTitleFlight,
  channels: ContainerTransformChannels,
  reducedMotion = false,
  tuckScreenY = 0,
): ExpandTitleLocalPose => {
  'worklet'
  const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = getContainerTransformStyle(
    progress,
    channels,
  )
  const soloPose = getExpandTitlePose(progress, flight, reducedMotion)
  const restPose = getExpandTitlePose(0, flight, reducedMotion)
  const reveal = reducedMotion ? 1 : getPillGroupReveal(progress)
  const restLeft = flight.containerLeft + flight.fullRect.left + restPose.translateX
  const restTop = flight.containerTop + flight.fullRect.top + restPose.translateY
  const soloLeft = translateX + flight.fullRect.left + soloPose.translateX
  const soloTop = translateY + flight.fullRect.top + soloPose.translateY
  const left = blendPillGroupValue(restLeft, soloLeft, reveal)
  const top = blendPillGroupValue(restTop, soloTop, reveal) + tuckScreenY
  const clipScaleX = blendPillGroupValue(restPose.clipScaleX, soloPose.clipScaleX, reveal)
  const clipScaleY = blendPillGroupValue(restPose.clipScaleY, soloPose.clipScaleY, reveal)
  const restGlyphX = restPose.clipScaleX * restPose.contentScaleX
  const restGlyphY = restPose.clipScaleY * restPose.contentScaleY
  const soloGlyphX = soloPose.clipScaleX * soloPose.contentScaleX
  const soloGlyphY = soloPose.clipScaleY * soloPose.contentScaleY
  const glyphX = blendPillGroupValue(restGlyphX, soloGlyphX, reveal)
  const glyphY = blendPillGroupValue(restGlyphY, soloGlyphY, reveal)

  return {
    clipScaleX: getContainerLocalScale(clipScaleX, scaleX),
    clipScaleY: getContainerLocalScale(clipScaleY, scaleY),
    contentScaleX: ratio(glyphX, clipScaleX),
    contentScaleY: ratio(glyphY, clipScaleY),
    translateX: getContainerLocalPoseX(left, translateX, scaleX, flight.fullRect.left),
    translateY: getContainerLocalPoseY(top, translateY, scaleY, flight.fullRect.top),
  }
}
