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
 * Transform-only title pose over the shared flight channels: position travels
 * over the full flight [0, 1] (fast start, smooth 70%→100% deceleration) while
 * scale growth concentrates in the last 10% [0.9, 1] (quadratic ease-in, sync
 * with the cover's final growth); identity transforms at p = 1. Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Title flight derived from the shared channels.
 * @param reducedMotion - Whether reduced motion asks for the final pose at once.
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
  const targetLeft = interpolate(flight.miniRect.left, flight.fullRect.left, t)
  const targetTop = interpolate(flight.miniRect.top, flight.fullRect.top, t)
  const targetWidth = interpolate(flight.miniRect.width, flight.fullRect.width, s)
  const targetHeight = interpolate(flight.miniRect.height, flight.fullRect.height, s)
  const clipScaleX = ratio(targetWidth, flight.fullRect.width)
  const clipScaleY = ratio(targetHeight, flight.fullRect.height)
  const glyphScale = interpolate(MINI_TO_FULL_FONT, 1, s)
  const containerLeft = flight.containerLeft * (1 - p)
  const containerTop = flight.containerTop * (1 - p)

  return {
    clipScaleX,
    clipScaleY,
    contentScaleX: ratio(glyphScale, clipScaleX),
    contentScaleY: ratio(glyphScale, clipScaleY),
    translateX: targetLeft - containerLeft - flight.fullRect.left,
    translateY: targetTop - containerTop - flight.fullRect.top,
  }
}

/**
 * Effective marquee viewport in fullscreen layout units. Rest keeps the mini
 * overflow threshold through the flight; landing switches to the fullscreen
 * TrackInfoRow width. Worklet-safe.
 * @param progress - Expand/collapse progress.
 * @param flight - Title flight derived from the shared channels.
 */
export const getTitleMarqueeViewportWidth = (
  progress: number,
  flight: ExpandTitleFlight,
): number => {
  'worklet'
  if (progress >= 1) return flight.fullRect.width

  return flight.miniRect.width / MINI_TO_FULL_FONT
}
