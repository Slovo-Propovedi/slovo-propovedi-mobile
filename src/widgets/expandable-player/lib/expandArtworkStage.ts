import { RADIUSES } from 'shared/ui/theme'
import { type ExpandArtworkFlight } from './expandArtworkFlight'
import { clamp01, type ExpandArtworkPose, finalArtworkPose, interpolate } from './expandStages'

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

// The mini-pill scale keeps the visual rest corner exactly at the retired mini
// cover radius after the layer's scale is applied.
const getRestRadius = (flight: ExpandArtworkFlight): number => {
  'worklet'
  return RADIUSES.low / (flight.miniSize / flight.fullSize)
}

const toContainerPose = (
  screenX: number,
  screenY: number,
  scale: number,
  radius: number,
  progress: number,
  flight: ExpandArtworkFlight,
): ExpandArtworkPose => {
  'worklet'
  const containerLeft = flight.sheetLeft * (1 - progress)
  const containerTop = flight.sheetTop * (1 - progress)

  return {
    opacity: 1,
    radius,
    scale,
    translateX: normalizeZero(screenX - containerLeft - flight.endCenterX),
    translateY: normalizeZero(screenY - containerTop - flight.endCenterY),
  }
}

const restPose = (flight: ExpandArtworkFlight): ExpandArtworkPose => {
  'worklet'

  return toContainerPose(
    flight.miniCenterX,
    flight.sheetTop + flight.pillHeight / 2,
    flight.miniSize / flight.fullSize,
    getRestRadius(flight),
    0,
    flight,
  )
}

/**
 * Screen-space rise of the growing sheet (and the cover/content riding it):
 * moves the top edge from `sheetTop` to 0 over expand progress. Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Flight geometry.
 */
export const getExpandArtworkSheetRide = (
  progress: number,
  flight: ExpandArtworkFlight,
): number => {
  'worklet'
  return -flight.sheetTop * clamp01(progress)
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
): ExpandArtworkPose => {
  'worklet'
  if (reducedMotion) return progress > 0 ? finalArtworkPose() : restPose(flight)

  const p = clamp01(progress)
  if (p <= 0) return restPose(flight)
  if (p >= 1) return finalArtworkPose()

  const miniScale = flight.miniSize / flight.fullSize
  const restCenterY = flight.sheetTop + flight.pillHeight / 2
  const mid = getArtworkMidProgress(flight)
  if (p <= mid)
    return toContainerPose(
      flight.miniCenterX,
      restCenterY + getExpandArtworkSheetRide(p, flight),
      miniScale,
      getRestRadius(flight),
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
  const easedScale = u * u
  const scale = interpolate(miniScale, 1, easedScale)
  const radius = interpolate(getRestRadius(flight), RADIUSES.slider, easedScale)

  return toContainerPose(screenX, screenY, scale, radius, p, flight)
}
