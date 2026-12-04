import { INDENTS, withAlpha } from 'shared/ui/theme'

// The page color is held flat only for the last few pixels of the layer: that
// solid tail sits below the controls row on top of the page fill of the same
// color, so the bottom edge of the layer is invisible. Above it the page color
// fades in ONE uniform ramp to full transparency and the layer ends transparent
// over the blurred artwork, so the top edge is invisible too.
const SOLID_PAGE_COLOR_START = 0.9
export const HERO_GRADIENT_LOCATIONS = [0, SOLID_PAGE_COLOR_START, 1] as const
// The gradient runs past the controls row into the solid zone: the page color
// ends on top of the page fill instead of meeting it at a visible edge.
export const HERO_GRADIENT_OVERLAP = INDENTS.medium
// Orientation is explicit: transparent at the TOP of the layer, solid at the
// BOTTOM. Relying on the library default once let the stop array be read
// bottom-up; the opaque stop then landed on the layer's top edge over the
// artwork and painted a hard band with a step at the cover seam.
export const HERO_GRADIENT_START = { x: 0.5, y: 0 } as const
export const HERO_GRADIENT_END = { x: 0.5, y: 1 } as const

const alpha = (color: string, value: number): string => {
  const result = withAlpha(color, value)

  return typeof result === 'string' ? result : color
}

/**
 * Stops of the hero info gradient, top to bottom: full transparency over the
 * blurred artwork, one uniform fade of the page color, then a few pixels of the
 * solid page color that sit invisibly on the page fill. There is no mid hue and
 * no cover primary, so the only visible transition is the page color fading
 * into the artwork; the page fill continues the solid end without a seam.
 * @param bottomColor - Page background color the solid end matches.
 */
export const getHeroGradientColors = (bottomColor: string): [string, string, string] => [
  alpha(bottomColor, 0),
  bottomColor,
  bottomColor,
]
