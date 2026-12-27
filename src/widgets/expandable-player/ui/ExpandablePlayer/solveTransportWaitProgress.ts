import {
  getExpandTitleEase,
  getExpandTitleScaleEase,
  invertExpandTitleEase,
  TITLE_SCALE_START,
} from './expandTitleEase'
import { type ExpandTitleFlight } from './expandTitlePose'
import { type ExpandTransportFlight } from './expandTransportFlight.types'

const BISECTION_STEPS = 32

const getTitleTopAtProgress = (progress: number, title: ExpandTitleFlight): number => {
  'worklet'
  const miniCenterY = title.miniRect.top + title.miniRect.height / 2
  const fullCenterY = title.fullRect.top + title.fullRect.height / 2
  const centerY = miniCenterY + (fullCenterY - miniCenterY) * getExpandTitleEase(progress)
  const height =
    title.miniRect.height +
    (title.fullRect.height - title.miniRect.height) * getExpandTitleScaleEase(progress)

  return centerY - height / 2
}

const bisectTitleTop = (
  playCenterY: number,
  title: ExpandTitleFlight,
  low: number,
  high: number,
): number => {
  'worklet'
  for (let step = 0; step < BISECTION_STEPS; step += 1) {
    const mid = (low + high) / 2
    if (getTitleTopAtProgress(mid, title) <= playCenterY) high = mid
    else low = mid
  }

  return high
}

/**
 * Progress at which the title block's top reaches the play row's rest vertical
 * centre — the play button waits on its mini slot until the titles have risen
 * to it. Solved from the title ease (closed-form inversion when the crossing
 * falls in the constant-speed/early tail; deterministic bisection if it lands
 * inside the title's final growth window). Geometry-derived, never a magic
 * constant. Worklet-safe.
 * @param flight - Transport flight carrying the title flight and play centre.
 */
export const solveTransportWaitProgress = (flight: ExpandTransportFlight): number => {
  'worklet'
  const playCenterY = flight.full.play.centerY
  const title = flight.title
  const startTop = getTitleTopAtProgress(0, title)
  if (startTop <= playCenterY) return 0
  const endTop = getTitleTopAtProgress(1, title)
  if (endTop >= playCenterY) return 1

  const miniCenterY = title.miniRect.top + title.miniRect.height / 2
  const fullCenterY = title.fullRect.top + title.fullRect.height / 2
  const deltaCenterY = fullCenterY - miniCenterY
  if (deltaCenterY < 0) {
    const tStar = (playCenterY - title.miniRect.top) / deltaCenterY
    const tAtScaleStart = getExpandTitleEase(TITLE_SCALE_START)
    if (tStar <= tAtScaleStart) return invertExpandTitleEase(tStar)
  }

  return bisectTitleTop(playCenterY, title, TITLE_SCALE_START, 1)
}
