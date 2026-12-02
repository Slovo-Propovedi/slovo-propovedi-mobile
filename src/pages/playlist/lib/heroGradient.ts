import { COLORS, withAlpha } from 'shared/ui/theme'

// The palette color must own the title band; the light scrim only sharpens text
// contrast on that already-tinted band.
const TITLE_SCRIM_ALPHA = 0.1
// Above this stop the artwork still peeks through the seam; from here the
// gradient is dense enough that the title band reads as the palette color.
const DOMINANT_ALPHA = 0.8
// Alpha reaches the dominant stop before the title starts, so the band over the
// artwork is ≥ ~70% palette even at its top edge.
export const HERO_GRADIENT_LOCATIONS = [0, 0.4, 1] as const

const alpha = (color: string, value: number): string => {
  const result = withAlpha(color, value)

  return typeof result === 'string' ? result : color
}

/**
 * Stops of the hero info gradient: clear at the very top (artwork peeks through
 * the seam), palette-dominant through the title band, solid by the controls row.
 * @param background - Resolved page background (palette dominant / brand).
 */
export const getHeroGradientColors = (background: string): [string, string, string] => [
  alpha(background, 0),
  alpha(background, DOMINANT_ALPHA),
  background,
]

/**
 * Scrim color behind the title, chosen by the palette's dark flag: a black
 * scrim under white text, a white scrim under dark text. It is intentionally
 * weak now that the gradient itself tints the band with the palette color.
 * @param isDark - Whether the resolved background is dark.
 */
export const getTitleScrimColor = (isDark: boolean): string =>
  alpha(isDark ? COLORS.black : COLORS.white, TITLE_SCRIM_ALPHA)
