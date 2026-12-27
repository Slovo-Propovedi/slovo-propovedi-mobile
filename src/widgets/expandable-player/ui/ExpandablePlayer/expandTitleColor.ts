import { getBackdropCrossfadeOpacity } from '../../lib/getBackdropCrossfadeOpacity'

/**
 * Backdrop opacity midpoint where the title/subtitle colour flip completes:
 * at the blurhash backdrop's mid blend the text is already white (or theme
 * colour before it), never a lingering mid-gray on the mid-tone background.
 */
export const TITLE_COLOR_FLIP_END = 0.5
/** Narrow transition band width in backdrop-opacity units. */
export const TITLE_COLOR_FLIP_SPAN = 0.08
export const TITLE_COLOR_FLIP_START = TITLE_COLOR_FLIP_END - TITLE_COLOR_FLIP_SPAN

/**
 * Colour mix progress of the persistent title: 0 = theme text colour, 1 =
 * fullscreen white. The band is tied to the backdrop crossfade opacity and
 * completes at its midpoint, keeping the transition short and deterministic.
 * Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const getTitleColorProgress = (progress: number): number => {
  'worklet'
  const backdrop = getBackdropCrossfadeOpacity(progress)
  if (backdrop <= TITLE_COLOR_FLIP_START) return 0
  if (backdrop >= TITLE_COLOR_FLIP_END) return 1

  return (backdrop - TITLE_COLOR_FLIP_START) / TITLE_COLOR_FLIP_SPAN
}
