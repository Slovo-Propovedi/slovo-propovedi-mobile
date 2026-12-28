import { isFlightActive } from '../../lib/expandStages'
import { FULLSCREEN_TRACK_FONT_SIZE, MINI_TRACK_FONT_SIZE } from '../../lib/trackTextMetrics'
import { getExpandTitleEase, getExpandTitleScaleEase } from './expandTitleEase'

const MINI_TO_FULL_FONT = MINI_TRACK_FONT_SIZE / FULLSCREEN_TRACK_FONT_SIZE

/** Rest mini text slot plus the fullscreen TrackInfoRow text slot. */
export interface ExpandTitleFlight {
  containerLeft: number
  containerTop: number
  fullRect: ExpandTitleRect
  miniRect: ExpandTitleRect
}

/** Screen-space rectangle of one title pose. */
export interface ExpandTitleRect {
  height: number
  left: number
  top: number
  width: number
}

/** Transform-only title pose relative to the fullscreen base frame. */
interface ExpandTitlePose {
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

const interpolate = (from: number, to: number, t: number): number => {
  'worklet'
  return from + (to - from) * t
}

const clamp01 = (value: number): number => {
  'worklet'
  return Math.min(Math.max(value, 0), 1)
}

const finalTitlePose = (): ExpandTitlePose => {
  'worklet'
  return {
    clipScaleX: 1,
    clipScaleY: 1,
    contentScaleX: 1,
    contentScaleY: 1,
    translateX: 0,
    translateY: 0,
  }
}

const restTitlePose = (flight: ExpandTitleFlight): ExpandTitlePose => {
  'worklet'
  const clipScaleX = ratio(flight.miniRect.width, flight.fullRect.width)
  const clipScaleY = ratio(flight.miniRect.height, flight.fullRect.height)

  return {
    clipScaleX,
    clipScaleY,
    contentScaleX: ratio(MINI_TO_FULL_FONT, clipScaleX),
    contentScaleY: ratio(MINI_TO_FULL_FONT, clipScaleY),
    translateX: flight.miniRect.left - flight.containerLeft - flight.fullRect.left,
    translateY: flight.miniRect.top - flight.containerTop - flight.fullRect.top,
  }
}

/**
 * Transform-only title pose: block center travels over [0, 1] (fast start,
 * 70%→100% deceleration); scale grows around it only in [0.9, 1]. Worklet-safe.
 * @param progress - Expand/collapse progress.
 * @param flight - Title flight derived from the shared channels.
 * @param reducedMotion - Reduced motion takes the final pose at once.
 */
export const getExpandTitlePose = (
  progress: number,
  flight: ExpandTitleFlight,
  reducedMotion = false,
): ExpandTitlePose => {
  'worklet'
  if (progress <= 0) return restTitlePose(flight)
  if (reducedMotion || progress >= 1) return finalTitlePose()

  const p = clamp01(progress)
  const t = getExpandTitleEase(p)
  const s = getExpandTitleScaleEase(p)
  const { fullRect: full, miniRect: mini } = flight
  const centerX = interpolate(mini.left + mini.width / 2, full.left + full.width / 2, t)
  const centerY = interpolate(mini.top + mini.height / 2, full.top + full.height / 2, t)
  const targetWidth = interpolate(mini.width, full.width, s)
  const targetHeight = interpolate(mini.height, full.height, s)
  const targetLeft = centerX - targetWidth / 2
  const targetTop = centerY - targetHeight / 2
  const clipScaleX = ratio(targetWidth, full.width)
  const clipScaleY = ratio(targetHeight, full.height)
  const glyphScale = interpolate(MINI_TO_FULL_FONT, 1, s)
  const containerLeft = flight.containerLeft * (1 - p)
  const containerTop = flight.containerTop * (1 - p)

  return {
    clipScaleX,
    clipScaleY,
    contentScaleX: ratio(glyphScale, clipScaleX),
    contentScaleY: ratio(glyphScale, clipScaleY),
    translateX: targetLeft - containerLeft - full.left,
    translateY: targetTop - containerTop - full.top,
  }
}

/**
 * Mini threshold at the collapsed rest (progress 0), fullscreen width in flight. Worklet-safe.
 * @param progress - Expand/collapse progress.
 * @param flight - Title flight derived from the shared channels.
 */
export const getTitleMarqueeViewportWidth = (
  progress: number,
  flight: ExpandTitleFlight,
): number => {
  'worklet'
  if (isFlightActive(progress)) return flight.fullRect.width

  return flight.miniRect.width / MINI_TO_FULL_FONT
}
