import { INDENTS, withAlpha } from 'shared/ui/theme'

// Above this stop the artwork still peeks through the seam; from here the
// gradient is dense enough that the title band reads as the palette color.
const DOMINANT_ALPHA = 0.8
// Alpha reaches the dominant stop before the title starts, so the band over the
// artwork is ≥ ~70% palette even at its top edge.
export const HERO_GRADIENT_LOCATIONS = [0, 0.4, 1] as const
// The gradient runs past the controls row into the solid zone: the palette color
// grows out of the ramp instead of meeting the solid fill at a visible edge.
export const HERO_GRADIENT_OVERLAP = INDENTS.medium

const alpha = (color: string, value: number): string => {
  const result = withAlpha(color, value)

  return typeof result === 'string' ? result : color
}

/**
 * Stops of the hero info gradient: clear at the very top (artwork peeks through
 * the seam), palette-dominant through the title band, solid by the controls row.
 * The colors are the RAW page background: the blurred cover and the background
 * both keep the artwork's true colors, so the solid stop matches the list below
 * without any scrim compositing. No overlay is added over the gradient.
 * @param background - Raw resolved page background (palette dominant / brand).
 */
export const getHeroGradientColors = (background: string): [string, string, string] => [
  alpha(background, 0),
  alpha(background, DOMINANT_ALPHA),
  background,
]
