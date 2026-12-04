import { INDENTS, withAlpha } from 'shared/ui/theme'

// The solid primary covers only the first few pixels of the layer, enough to
// hide the top edge against the blurred artwork. Everything below is one
// uniform fade of that same primary to full transparency.
const SOLID_PRIMARY_END = 0.06
export const HERO_GRADIENT_LOCATIONS = [0, SOLID_PRIMARY_END, 1] as const
// The gradient runs past the controls row into the solid zone: the primary
// fades out underneath the page fill instead of meeting it at a visible edge.
export const HERO_GRADIENT_OVERLAP = INDENTS.medium

const alpha = (color: string, value: number): string => {
  const result = withAlpha(color, value)

  return typeof result === 'string' ? result : color
}

/**
 * Stops of the hero info gradient: a few pixels of solid `primaryColor`, then a
 * uniform fade of the SAME primary to full transparency. There is no intermediate
 * hue and no ramp to the page bottom color — the transparent tail lets the page
 * fill (the cover's bottom color) show through, so the artwork/primary reads as
 * fading into the page. Both ends are the raw palette value, so no scrim
 * compositing is involved.
 * @param primaryColor - Cover primary color painted at the top of the ramp.
 */
export const getHeroGradientColors = (primaryColor: string): [string, string, string] => [
  primaryColor,
  primaryColor,
  alpha(primaryColor, 0),
]
