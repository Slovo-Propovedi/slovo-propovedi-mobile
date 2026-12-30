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
import {
  type ExpandTransportButtonPose,
  type ExpandTransportFlight,
  type ExpandTransportPose,
  type ExpandTransportSlot,
} from './expandTransportFlight.types'
import { getExpandTransportPose } from './expandTransportPose'

/** Per-axis container-local pose of one persistent transport button. */
interface ExpandTransportLocalButtonPose {
  opacity: number
  scaleX: number
  scaleY: number
  translateX: number
  translateY: number
}

/** Container-local poses of the three persistent transport buttons. */
interface ExpandTransportLocalPose {
  next: ExpandTransportLocalButtonPose
  play: ExpandTransportLocalButtonPose
  prev: ExpandTransportLocalButtonPose
}

/**
 * Converts the screen-space transport poses into the static fullscreen
 * container's local coordinates through the shared M1 local-pose helpers. The
 * transport stays locked to the pill row group for the first slice of the
 * flight and blends into its solo staged flight after that, so it moves with
 * the cover and title near the pill. The optional tuckScreenY offset is applied
 * in screen space before the Y conversion, and the optional shiftX translates
 * every slot horizontally (the wide queue panel shift). Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Transport flight derived from the shared channels.
 * @param channels - Pre-paint window geometry channels.
 * @param reducedMotion - Whether the system asks for reduced motion.
 * @param tuckScreenY - Screen-space tuck/pill-shift offset in dp.
 * @param shiftX - Horizontal layer shift in dp (wide queue panel shift).
 */
export const getLocalExpandTransportPose = (
  progress: number,
  flight: ExpandTransportFlight,
  channels: ContainerTransformChannels,
  reducedMotion = false,
  tuckScreenY = 0,
  shiftX = 0,
): ExpandTransportLocalPose => {
  'worklet'
  const solo = getExpandTransportPose(progress, flight, reducedMotion)
  const rest = getExpandTransportPose(0, flight, reducedMotion)
  const reveal = reducedMotion ? 1 : getPillGroupReveal(progress)
  const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = getContainerTransformStyle(
    progress,
    channels,
  )
  const toLocal = (
    restButton: ExpandTransportButtonPose,
    soloButton: ExpandTransportButtonPose,
    full: ExpandTransportSlot,
  ): ExpandTransportLocalButtonPose => {
    'worklet'
    const centerX = blendPillGroupValue(restButton.centerX, soloButton.centerX, reveal)
    const centerY =
      blendPillGroupValue(restButton.centerY, soloButton.centerY, reveal) + tuckScreenY
    const scale = blendPillGroupValue(restButton.scale, soloButton.scale, reveal)
    const opacity = blendPillGroupValue(restButton.opacity, soloButton.opacity, reveal)

    return {
      opacity,
      scaleX: getContainerLocalScale(scale, scaleX),
      scaleY: getContainerLocalScale(scale, scaleY),
      translateX: getContainerLocalPoseX(centerX, translateX, scaleX, full.centerX) + shiftX,
      translateY: getContainerLocalPoseY(centerY, translateY, scaleY, full.centerY),
    }
  }

  const toLocalPose = (button: keyof ExpandTransportPose) => {
    'worklet'

    return toLocal(rest[button], solo[button], flight.full[button])
  }

  return { next: toLocalPose('next'), play: toLocalPose('play'), prev: toLocalPose('prev') }
}

/**
 * Builds one transport slot's animated style from its local pose: the
 * translate/scale transform (centre-anchored) and the opacity multiplied by the
 * collapsed-rest pill fade.
 * @param pose - Container-local pose of the slot.
 * @param fade - Pill fade factor at the collapsed rest (1 in flight/fullscreen).
 */
export const getTransportSlotStyle = (pose: ExpandTransportLocalButtonPose, fade: number) => {
  'worklet'

  return {
    opacity: pose.opacity * fade,
    transform: [
      { translateX: pose.translateX },
      { translateY: pose.translateY },
      { scaleX: pose.scaleX },
      { scaleY: pose.scaleY },
    ],
  }
}
