import { getQueueMorphWindowProgress } from '../../lib/queueMorphPose'
import { type ExpandTitleFlight, getTitleMarqueeViewportWidth } from './expandTitlePose'

/**
 * Marquee viewport of the persistent title across the queue morph: the mini
 * threshold in flight, the fullscreen TrackInfoRow width at rest, narrowing to
 * the compact queue title slot at the list end. On the wide layout the title
 * never morphs into the compact row, so the fullscreen width stays. Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Screen-space title flight geometry.
 * @param queueProgress - Queue morph progress (0 = cover, 1 = list).
 * @param compactViewportWidth - Marquee viewport of the compact queue title slot.
 * @param wide - Whether the wide fullscreen layout applies.
 */
export const getTitleQueueViewportWidth = (
  progress: number,
  flight: ExpandTitleFlight,
  queueProgress: number,
  compactViewportWidth: number,
  wide: boolean,
): number => {
  'worklet'
  const baseWidth = getTitleMarqueeViewportWidth(progress, flight)
  if (wide || queueProgress <= 0) return baseWidth

  const t = getQueueMorphWindowProgress(queueProgress)

  return baseWidth + (compactViewportWidth - baseWidth) * t
}
