import {
  type ExpandTransportButtonPose,
  type ExpandTransportSlot,
} from './expandTransportFlight.types'

/**
 * Cubic smoothstep: zero velocity at both ends of [0, 1].
 * @param value - Raw ramp position.
 */
export const smoothstep = (value: number): number => {
  'worklet'
  const t = Math.min(Math.max(value, 0), 1)

  return t * t * (3 - 2 * t)
}

/**
 * Smooth 0→1 phase ramp over `[start, end]`, clamped outside the window and
 * velocity-continuous at both edges. Worklet-safe.
 * @param progress - Expand/collapse progress.
 * @param start - Window start progress.
 * @param end - Window end progress.
 */
export const phase = (progress: number, start: number, end: number): number => {
  'worklet'
  if (progress <= start) return 0
  if (progress >= end) return 1

  return smoothstep((progress - start) / (end - start))
}

/**
 * Composes one button pose from the staged vertical/horizontal/growth ramps.
 * Worklet-safe.
 * @param mini - Rest slot of the button.
 * @param full - Fullscreen slot of the button.
 * @param up - Vertical phase ramp.
 * @param left - Horizontal phase ramp.
 * @param grow - Scale growth ramp.
 */
export const buttonPose = (
  mini: ExpandTransportSlot,
  full: ExpandTransportSlot,
  up: number,
  left: number,
  grow: number,
): ExpandTransportButtonPose => {
  'worklet'

  return {
    centerX: mini.centerX + (full.centerX - mini.centerX) * left,
    centerY: mini.centerY + (full.centerY - mini.centerY) * up,
    opacity: 1,
    scale: mini.scale + (1 - mini.scale) * grow,
  }
}
