import { MIN_TOUCH_TARGET, PLAYER_SIZES } from 'shared/ui/theme'
import { clamp01 } from '../../lib/expandStages'
import { getContainerLocalPoseX, getContainerLocalScale } from '../../lib/getContainerLocalPose'
import {
  type ContainerTransformChannels,
  getContainerTransformStyle,
} from '../../lib/getContainerTransformStyle'
import { PLAYER_ROWS_GAP } from '../FullscreenContent/expandedControlsStyles'
import { TITLE_SCALE_START } from './expandTitleEase'
import { type ExpandTransportFlight } from './expandTransportFlight.types'
import { phase, smoothstep } from './expandTransportPhase'
import { getExpandTransportPose } from './expandTransportPose'

/** Progress where the queue finishes emerging from under the play button. */
const ACTIONS_QUEUE_END = 0.95
/** Progress where repeat/menu start spreading from the queue slot. */
const ACTIONS_SIDES_START = ACTIONS_QUEUE_END
const QUEUE_START_SCALE = 0.5
const PLAY_HALF = PLAYER_SIZES.fullscreenPlaySize / 2
const TRANSPORT_ROW_HEIGHT = Math.max(PLAYER_SIZES.fullscreenPlaySize, MIN_TOUCH_TARGET)
const ACTIONS_CENTER_DROP = TRANSPORT_ROW_HEIGHT / 2 + PLAYER_ROWS_GAP + MIN_TOUCH_TARGET / 2

/** Container-local pose of one actions-row button. */
interface ExpandActionSlotPose {
  opacity: number
  scaleX: number
  scaleY: number
  translateX: number
  translateY: number
}

/** Staged poses of the actions row (repeat / queue / menu). */
interface ExpandActionsPose {
  menu: ExpandActionSlotPose
  queue: ExpandActionSlotPose
  repeat: ExpandActionSlotPose
}

const finalSlotPose = (): ExpandActionSlotPose => {
  'worklet'

  return { opacity: 1, scaleX: 1, scaleY: 1, translateX: 0, translateY: 0 }
}

const getActionsRestScreenY = (
  progress: number,
  actionsCenterY: number,
  channels: ContainerTransformChannels,
): number => {
  'worklet'
  const [, { translateY }, , { scaleY }] = getContainerTransformStyle(progress, channels)
  const fullScreenHeight = channels.fullScreenHeightShared.value

  return translateY + scaleY * fullScreenHeight + actionsCenterY - fullScreenHeight
}

/**
 * Staged emergence of the actions row tied to the transport landing: the
 * queue button grows and fades from the play button's screen position to its
 * slot (hidden while its centre is inside the play rect), then repeat and menu
 * spread left/right from the queue slot to their slots. Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Transport flight derived from the shared channels.
 * @param channels - Pre-paint window geometry channels.
 * @param reducedMotion - Reduced motion takes the final poses at once.
 */
export const getExpandActionsPose = (
  progress: number,
  flight: ExpandTransportFlight,
  channels: ContainerTransformChannels,
  reducedMotion = false,
): ExpandActionsPose => {
  'worklet'
  if (reducedMotion)
    return { menu: finalSlotPose(), queue: finalSlotPose(), repeat: finalSlotPose() }

  const [{ translateX }, , { scaleX }] = getContainerTransformStyle(progress, channels)
  const centerX = flight.full.play.centerX
  const sideOffset = flight.full.next.centerX - centerX
  const actionsCenterY = flight.full.play.centerY + ACTIONS_CENTER_DROP
  const restScreenY = getActionsRestScreenY(progress, actionsCenterY, channels)
  const play = getExpandTransportPose(progress, flight).play
  const slotScreenX = translateX + scaleX * centerX

  const queuePhase = phase(progress, TITLE_SCALE_START, ACTIONS_QUEUE_END)
  const queueScreenX = play.centerX + (slotScreenX - play.centerX) * queuePhase
  const queueScreenY = play.centerY + (restScreenY - play.centerY) * queuePhase
  const queueScale = QUEUE_START_SCALE + (1 - QUEUE_START_SCALE) * queuePhase
  const playHalf = PLAY_HALF * play.scale
  const queueClear = clamp01((queueScreenY - play.centerY - playHalf) / PLAY_HALF)
  const queue: ExpandActionSlotPose = {
    opacity: smoothstep(queueClear) * queuePhase,
    scaleX: getContainerLocalScale(queueScale, scaleX),
    scaleY: queueScale,
    translateX: getContainerLocalPoseX(queueScreenX, translateX, scaleX, centerX),
    translateY: queueScreenY - restScreenY,
  }

  const sidesPhase = phase(progress, ACTIONS_SIDES_START, 1)
  const sideSpread = scaleX * sideOffset * sidesPhase
  const sideClear = clamp01((sideSpread - PLAY_HALF) / (scaleX * sideOffset - PLAY_HALF))
  const side: ExpandActionSlotPose = {
    opacity: smoothstep(sideClear) * sidesPhase,
    scaleX: 1,
    scaleY: 1,
    translateX: sideOffset * (1 - sidesPhase),
    translateY: 0,
  }
  const menu: ExpandActionSlotPose = { ...side, translateX: sideOffset * (sidesPhase - 1) }

  return { menu, queue, repeat: side }
}
