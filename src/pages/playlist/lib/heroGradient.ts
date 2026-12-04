import { INDENTS, withAlpha } from 'shared/ui/theme'

// The artwork still peeks through at the very top of the ramp; over this short
// lead-in the gradient fades the blurred cover into the solid primary, so the
// top edge of the layer stays invisible instead of cutting the artwork.
const LEAD_IN_END = 0.12
// The solid primary holds through the title and the top of the controls row and
// runs one medium inset past the cover seam. With the controls row the gradient
// is ~130 dp tall, so this lands ~17 dp below the seam: the primary block reads
// a touch lower than the seam before the ramp to the page bottom color starts.
const SOLID_PRIMARY_END = 0.62
export const HERO_GRADIENT_LOCATIONS = [0, LEAD_IN_END, SOLID_PRIMARY_END, 1] as const
// The gradient runs past the controls row into the solid zone: the palette color
// grows out of the ramp instead of meeting the solid fill at a visible edge.
export const HERO_GRADIENT_OVERLAP = INDENTS.medium

const alpha = (color: string, value: number): string => {
  const result = withAlpha(color, value)

  return typeof result === 'string' ? result : color
}

/**
 * Stops of the hero info gradient: the blurred artwork fades into the solid
 * `primaryColor` over a short lead-in, the primary holds as one solid block down
 * past the cover seam, then ramps smoothly into the page `bottomColor`. Starting
 * with the primary and holding it lower than the seam removes the hard edge
 * between the solid color block and the gradient; the trailing ramp meets the
 * list background exactly. Both colors are the raw palette values, so no scrim
 * compositing is involved.
 * @param primaryColor - Cover primary color (the solid block / brand fallback).
 * @param bottomColor - Cover bottom-strip color (the page background).
 */
export const getHeroGradientColors = (
  primaryColor: string,
  bottomColor: string,
): [string, string, string, string] => [
  alpha(primaryColor, 0),
  primaryColor,
  primaryColor,
  bottomColor,
]
