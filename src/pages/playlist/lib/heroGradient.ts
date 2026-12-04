import { INDENTS, withAlpha } from 'shared/ui/theme'

// The solid page color covers only the first few pixels of the layer, enough to
// hide the top edge against the blurred artwork. Everything above is one
// uniform fade of that same page color to full transparency.
const SOLID_PAGE_COLOR_END = 0.06
export const HERO_GRADIENT_LOCATIONS = [0, SOLID_PAGE_COLOR_END, 1] as const
// The gradient runs past the controls row into the solid zone: the page color
// fades out underneath the page fill instead of meeting it at a visible edge.
export const HERO_GRADIENT_OVERLAP = INDENTS.medium

const alpha = (color: string, value: number): string => {
  const result = withAlpha(color, value)

  return typeof result === 'string' ? result : color
}

/**
 * Stops of the hero info gradient: a few pixels of solid page color, then a
 * uniform fade of the SAME color to full transparency. There is no intermediate
 * hue and no cover primary: the page background (the cover's bottom color)
 * visually continues upward over the blurred artwork, so the seam disappears
 * without introducing a foreign color. Both ends are derived from the page
 * color, so no scrim compositing is involved.
 * @param bottomColor - Page background color painted at the bottom of the ramp.
 */
export const getHeroGradientColors = (bottomColor: string): [string, string, string] => [
  bottomColor,
  bottomColor,
  alpha(bottomColor, 0),
]
