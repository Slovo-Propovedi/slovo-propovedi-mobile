import { compositeOverBlack } from '../theme/withAlpha'

// Flat stand-in for the darkening the cover used to get from
// `BlurView tint='dark'` at intensity 70. expo-blur implements that tint as a
// near-black layer: rgba(25, 25, 25, 0.48) on Android and 0.55 on web (the
// native iOS dark material is similarly dense), while the earlier cover
// overlay used 0.3. A flat 0.3 black is the documented equivalent and — unlike
// the tint — applies the same to any color plane, so the cover and the page
// share it instead of deriving a darkened dominant per artwork.
const DARK_SCRIM_ALPHA = 0.3

export const DARK_SCRIM_COLOR = `rgba(0, 0, 0, ${DARK_SCRIM_ALPHA})`

/**
 * Paints an opaque color the way it reads under one shared scrim layer. The
 * page background puts the scrim above the raw color; an opaque layer above it
 * (the hero gradient's solid stop) would hide that scrim, so it must paint this
 * composited color instead — same alpha, exactly one darkening per plane.
 * @param color - Opaque palette dominant / brand color.
 */
export const getScrimmedColor = (color: string): string => {
  const result = compositeOverBlack(color, DARK_SCRIM_ALPHA)

  return typeof result === 'string' ? result : color
}
