import { type ExpandTitleFlight, getExpandTitlePose } from './expandTitlePose'

/** Screen-space rectangle of the persistent title block at a progress. */
interface ExpandTitleScreenRect {
  bottom: number
  left: number
  right: number
  top: number
}

/**
 * Screen-space rectangle of the persistent title block, derived from the same
 * pose the title layer applies: the mini slot at p = 0, the fullscreen
 * TrackInfoRow slot at p = 1. Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Title flight derived from the shared channels.
 */
export const getExpandTitleScreenRect = (
  progress: number,
  flight: ExpandTitleFlight,
): ExpandTitleScreenRect => {
  'worklet'
  const p = Math.min(Math.max(progress, 0), 1)
  const pose = getExpandTitlePose(p, flight)
  const left = flight.containerLeft * (1 - p) + flight.fullRect.left + pose.translateX
  const top = flight.containerTop * (1 - p) + flight.fullRect.top + pose.translateY

  return {
    bottom: top + flight.fullRect.height * pose.clipScaleY,
    left,
    right: left + flight.fullRect.width * pose.clipScaleX,
    top,
  }
}
