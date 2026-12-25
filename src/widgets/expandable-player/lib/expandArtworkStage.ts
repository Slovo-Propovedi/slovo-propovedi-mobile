import { type ExpandArtworkFlight } from './expandArtworkFlight'
import { clamp01, type ExpandStagePose, finalPose, interpolate } from './expandStages'

/**
 * Expand progress at which the cover centre (riding half the pill height below
 * the rising sheet top) reaches the vertical middle of the window: the phase-1
 * → phase-2 boundary, derived from the window height.
 * @param flight - Flight geometry.
 */
export const getArtworkMidProgress = (flight: ExpandArtworkFlight): number => {
  'worklet'
  const restCenterY = flight.sheetTop + flight.pillHeight / 2
  if (flight.sheetTop <= 0 || restCenterY <= flight.windowHeight / 2) return 0

  return clamp01((restCenterY - flight.windowHeight / 2) / flight.sheetTop)
}

const normalizeZero = (value: number): number => {
  'worklet'
  return value === 0 ? 0 : value
}

const toContainerPose = (
  screenX: number,
  screenY: number,
  scale: number,
  progress: number,
  flight: ExpandArtworkFlight,
): ExpandStagePose => {
  'worklet'
  const containerLeft = flight.sheetLeft * (1 - progress)
  const containerTop = flight.sheetTop * (1 - progress)

  return {
    opacity: 1,
    scale,
    translateX: normalizeZero(screenX - containerLeft - flight.endCenterX),
    translateY: normalizeZero(screenY - containerTop - flight.endCenterY),
  }
}

const restPose = (flight: ExpandArtworkFlight): ExpandStagePose => {
  'worklet'

  return toContainerPose(
    flight.miniCenterX,
    flight.sheetTop + flight.pillHeight / 2,
    flight.miniSize / flight.fullSize,
    0,
    flight,
  )
}

/**
 * Two-phase cover pose relative to the expanding sheet container:
 * phase 1 rides the growing sheet upward at mini size, pinned at the original
 * screen X, until the cover centre reaches the window middle; phase 2 follows a
 * quadratic arc (control point at the destination X on the mid-screen line) to
 * the fullscreen cover slot while scaling with a quadratic ease-in.
 * Worklet-safe.
 * @param progress - Expand progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Flight geometry.
 * @param reducedMotion - Whether the system asks for reduced motion.
 */
export const getExpandArtworkPose = (
  progress: number,
  flight: ExpandArtworkFlight,
  reducedMotion = false,
): ExpandStagePose => {
  'worklet'
  if (reducedMotion) return progress > 0 ? finalPose() : restPose(flight)

  const p = clamp01(progress)
  if (p <= 0) return restPose(flight)
  if (p >= 1) return finalPose()

  const miniScale = flight.miniSize / flight.fullSize
  const restCenterY = flight.sheetTop + flight.pillHeight / 2
  const mid = getArtworkMidProgress(flight)
  if (p <= mid)
    return toContainerPose(
      flight.miniCenterX,
      restCenterY - flight.sheetTop * p,
      miniScale,
      p,
      flight,
    )

  const u = clamp01((p - mid) / (1 - mid))
  const startX = flight.miniCenterX
  const startY = restCenterY - flight.sheetTop * mid
  const controlX = flight.endCenterX
  const controlY = startY
  const inverse = 1 - u
  const screenX =
    inverse * inverse * startX + 2 * inverse * u * controlX + u * u * flight.endCenterX
  const screenY =
    inverse * inverse * startY + 2 * inverse * u * controlY + u * u * flight.endCenterY
  const scale = interpolate(miniScale, 1, u * u)

  return toContainerPose(screenX, screenY, scale, p, flight)
}
