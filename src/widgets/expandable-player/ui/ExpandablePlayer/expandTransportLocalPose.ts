import {
  getContainerLocalPoseX,
  getContainerLocalPoseY,
  getContainerLocalScale,
} from '../../lib/getContainerLocalPose'
import {
  type ContainerTransformChannels,
  getContainerTransformStyle,
} from '../../lib/getContainerTransformStyle'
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
 * container's local coordinates through the shared M1 local-pose helpers.
 * The optional tuckScreenY offset is applied in screen space before the Y
 * conversion, so the pill tuck/search slide lands at the same screen distance.
 * Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Transport flight derived from the shared channels.
 * @param channels - Pre-paint window geometry channels.
 * @param reducedMotion - Whether the system asks for reduced motion.
 * @param tuckScreenY - Screen-space tuck/pill-shift offset in dp.
 */
export const getLocalExpandTransportPose = (
  progress: number,
  flight: ExpandTransportFlight,
  channels: ContainerTransformChannels,
  reducedMotion = false,
  tuckScreenY = 0,
): ExpandTransportLocalPose => {
  'worklet'
  const pose = getExpandTransportPose(progress, flight, reducedMotion)
  const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = getContainerTransformStyle(
    progress,
    channels,
  )
  const toLocal = (
    button: ExpandTransportButtonPose,
    full: ExpandTransportSlot,
  ): ExpandTransportLocalButtonPose => {
    'worklet'

    return {
      opacity: button.opacity,
      scaleX: getContainerLocalScale(button.scale, scaleX),
      scaleY: getContainerLocalScale(button.scale, scaleY),
      translateX: getContainerLocalPoseX(button.centerX, translateX, scaleX, full.centerX),
      translateY: getContainerLocalPoseY(
        button.centerY + tuckScreenY,
        translateY,
        scaleY,
        full.centerY,
      ),
    }
  }

  const toLocalPose = (button: keyof ExpandTransportPose) => {
    'worklet'

    return toLocal(pose[button], flight.full[button])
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
