import { withAlpha } from 'shared/ui/theme'

// The band is bottom-anchored inside the cover frame, so its lower edge IS the
// cover seam: the ramp reaches the solid page color exactly where the artwork
// ends and the page fill of the same color continues below — the two solids
// meet without an edge. 120 dp keeps the blurred artwork clearly visible above
// the band while giving the crossfade a long, gentle run.
export const HERO_GRADIENT_FADE_HEIGHT = 120
// Two stops spanning the whole band: the page-color ramp is spread across the
// entire overlap with no flat section, so the artwork melts into the page fill.
export const HERO_GRADIENT_LOCATIONS = [0, 1] as const
// Orientation is explicit: transparent at the TOP of the band, solid at the
// BOTTOM (the seam). Relying on the library default once let the stop array be
// read bottom-up; the opaque stop then landed on the band's top edge over the
// artwork and painted a hard band with a step at the cover seam.
export const HERO_GRADIENT_START = { x: 0.5, y: 0 } as const
export const HERO_GRADIENT_END = { x: 0.5, y: 1 } as const

const alpha = (color: string, value: number): string => {
  const result = withAlpha(color, value)

  return typeof result === 'string' ? result : color
}

/**
 * Stops of the hero fade band, top to bottom: full transparency where the band
 * opens over the blurred artwork, then the page color at full opacity at the
 * cover seam. Both stops derive from the page color, so there is no mid hue and
 * no cover primary; below the seam the page fill continues the solid end
 * without a seam.
 * @param bottomColor - Page background color the band fades into.
 */
export const getHeroGradientColors = (bottomColor: string): [string, string] => [
  alpha(bottomColor, 0),
  bottomColor,
]
