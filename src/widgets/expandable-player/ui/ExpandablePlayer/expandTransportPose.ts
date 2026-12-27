import { getExpandTitleScaleEase, TITLE_SCALE_START } from './expandTitleEase'
import { type ExpandTransportFlight, type ExpandTransportPose } from './expandTransportFlight.types'
import { buttonPose, phase } from './expandTransportPhase'
import { solveTransportWaitProgress } from './solveTransportWaitProgress'

/** Progress where the persistent transport's final growth window starts. */
export const TRANSPORT_FLIGHT_END = TITLE_SCALE_START

const restPose = (flight: ExpandTransportFlight): ExpandTransportPose => {
  'worklet'

  return {
    next: {
      centerX: flight.mini.play.centerX,
      centerY: flight.mini.play.centerY,
      opacity: flight.wide ? 1 : 0,
      scale: flight.wide ? flight.mini.next.scale : 1,
    },
    play: { ...flight.mini.play, opacity: 1 },
    prev: {
      centerX: flight.mini.play.centerX,
      centerY: flight.mini.play.centerY,
      opacity: flight.wide ? 1 : 0,
      scale: flight.wide ? flight.mini.prev.scale : 1,
    },
  }
}

const finalPose = (flight: ExpandTransportFlight): ExpandTransportPose => {
  'worklet'
  const { full } = flight

  return {
    next: { ...full.next, opacity: 1 },
    play: { ...full.play, opacity: 1 },
    prev: { ...full.prev, opacity: 1 },
  }
}

/**
 * Persistent transport motion over expand progress: waits until the title top
 * reaches the play row centre, rises to the final vertical centre, slides to
 * the final horizontal point by the title-growth start, then grows in the same
 * [0.9, 1] window as the title/cover. On mobile prev/next emerge from under the
 * play button during that last window; on wide they fly with the trio.
 * Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Transport flight derived from the shared channels.
 * @param reducedMotion - Reduced motion takes the final pose at once.
 */
export const getExpandTransportPose = (
  progress: number,
  flight: ExpandTransportFlight,
  reducedMotion = false,
): ExpandTransportPose => {
  'worklet'
  if (progress <= 0) return restPose(flight)
  if (reducedMotion || progress >= 1) return finalPose(flight)

  const wait = solveTransportWaitProgress(flight)
  const mid = (wait + TRANSPORT_FLIGHT_END) / 2
  const up = phase(progress, wait, mid)
  const left = phase(progress, mid, TRANSPORT_FLIGHT_END)
  const grow = getExpandTitleScaleEase(progress)
  const play = buttonPose(flight.mini.play, flight.full.play, up, left, grow)

  if (flight.wide) {
    const leftSide = phase(progress, mid, TRANSPORT_FLIGHT_END)
    const prev = buttonPose(flight.mini.prev, flight.full.prev, up, leftSide, grow)
    const next = buttonPose(flight.mini.next, flight.full.next, up, leftSide, grow)

    return { next, play, prev }
  }

  const spread = phase(progress, TRANSPORT_FLIGHT_END, 1)
  const sidesHidden = progress < TRANSPORT_FLIGHT_END

  return {
    next: sidesHidden
      ? { centerX: play.centerX, centerY: play.centerY, opacity: 0, scale: 1 }
      : {
          centerX:
            flight.full.play.centerX +
            (flight.full.next.centerX - flight.full.play.centerX) * spread,
          centerY: flight.full.play.centerY,
          opacity: spread,
          scale: 1,
        },
    play,
    prev: sidesHidden
      ? { centerX: play.centerX, centerY: play.centerY, opacity: 0, scale: 1 }
      : {
          centerX:
            flight.full.play.centerX +
            (flight.full.prev.centerX - flight.full.play.centerX) * spread,
          centerY: flight.full.play.centerY,
          opacity: spread,
          scale: 1,
        },
  }
}
