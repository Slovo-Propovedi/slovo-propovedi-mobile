const FLING_PROJECTION_MS = 300

const MIN_VELOCITY_SPAN_MS = 1

// A key step must skip the offset the slider already rests on; the tolerance
// absorbs the sub-pixel position of a glide still in flight.
const STEP_EPSILON_PX = 1

export interface ScrollSample {
  scrollLeft: number
  time: number
}

export type SliderStepDirection = 'next' | 'previous'

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

export const findNearestOffset = (position: number, offsets: number[]): null | number => {
  let nearest: null | number = null
  for (const offset of offsets)
    if (nearest === null || Math.abs(offset - position) < Math.abs(nearest - position))
      nearest = offset

  return nearest
}

// Arrow keys move one snap offset at a time: forward to the first offset past
// the current position, backward to the last one before it.
export const findStepOffset = (
  position: number,
  offsets: number[],
  direction: SliderStepDirection,
): null | number => {
  if (direction === 'next')
    return offsets.find(offset => offset > position + STEP_EPSILON_PX) ?? null

  const previousBound = position - STEP_EPSILON_PX
  for (let index = offsets.length - 1; index >= 0; index -= 1) {
    const offset = offsets[index]
    if (offset !== undefined && offset < previousBound) return offset
  }

  return null
}

// Скорость пальца по краям окна сэмплов (px/ms); вырожденное окно — покой.
export const computeFlingVelocity = (samples: ScrollSample[]): number => {
  const first = samples[0]
  const last = samples[samples.length - 1]
  if (!first || !last || samples.length < 2) return 0
  const span = last.time - first.time
  if (span < MIN_VELOCITY_SPAN_MS) return 0
  return (last.scrollLeft - first.scrollLeft) / span
}

interface ProjectFlingTargetOptions {
  maxTravelPx: number
  offsets: number[]
  scrollLeft: number
  velocity: number
}

// Проекция скорости ограничена maxTravelPx (аналог decelerationRate='fast'):
// флинг не улетает далеко, а ближайший снап к проекции становится целью.
export const projectFlingTarget = ({
  maxTravelPx,
  offsets,
  scrollLeft,
  velocity,
}: ProjectFlingTargetOptions): number => {
  const projected = scrollLeft + velocity * FLING_PROJECTION_MS
  const bounded = scrollLeft + clamp(projected - scrollLeft, -maxTravelPx, maxTravelPx)
  return findNearestOffset(bounded, offsets) ?? scrollLeft
}
