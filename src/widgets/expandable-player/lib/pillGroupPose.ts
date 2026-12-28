import { MINI_PILL_TUCK_DISTANCE } from './getMiniPlayerGeometry'

/**
 * Progress at which the pill row group starts leaving its rest pose. While the
 * flight is inside this window the persistent cover, title and transport stay
 * locked onto the pill row, so the whole pill content moves as one rigid group
 * instead of each layer peeling away on its own timeline.
 */
const PILL_GROUP_LOCK_END = 0.2

/**
 * Blend weight from the rigid pill group pose (0) to the solo flight pose (1).
 * Locked for the first slice of the flight, then a smoothstep up to 1 at the
 * fullscreen end. Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const getPillGroupReveal = (progress: number): number => {
  'worklet'
  if (progress <= PILL_GROUP_LOCK_END) return 0
  if (progress >= 1) return 1
  const t = (progress - PILL_GROUP_LOCK_END) / (1 - PILL_GROUP_LOCK_END)

  return t * t * (3 - 2 * t)
}

/**
 * Mixes a rest value toward its solo flight value by the group reveal.
 * Worklet-safe.
 * @param rest - Value at the pill rest.
 * @param solo - Value on the layer's own flight path.
 * @param reveal - Group reveal weight (0 = locked at rest, 1 = solo).
 */
export const blendPillGroupValue = (rest: number, solo: number, reveal: number): number => {
  'worklet'
  return rest + (solo - rest) * reveal
}

/**
 * Screen-space tuck/pill-shift offset shared by the persistent pill layers
 * (cover, title, transport) so the same drivers move the whole pill content
 * together. Worklet-safe.
 * @param focusProgress - Search-focus tuck progress.
 * @param pillShift - Compact ↔ wide layout slide in dp.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const getPillTuckScreenY = (
  focusProgress: number,
  pillShift: number,
  progress: number,
): number => {
  'worklet'
  return (MINI_PILL_TUCK_DISTANCE * focusProgress + pillShift) * (1 - progress)
}
