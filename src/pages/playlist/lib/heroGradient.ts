import { COLORS, withAlpha } from 'shared/ui/theme'

// Mid-range scrim: strong enough to keep the title readable over raw blurred
// artwork, weak enough not to read as a solid band on top of the cover.
const TITLE_SCRIM_ALPHA = 0.2

const alpha = (color: string, value: number): string => {
  const result = withAlpha(color, value)

  return typeof result === 'string' ? result : color
}

/**
 * Stops of the hero info gradient: clear at the top (artwork keeps showing
 * through the seam) and fully dominant at the bottom of the controls row.
 * @param background - Resolved page background (palette dominant / brand).
 */
export const getHeroGradientColors = (background: string): [string, string] => [
  alpha(background, 0),
  background,
]

/**
 * Scrim color behind the title, chosen by the palette's dark flag: a black
 * scrim under white text, a white scrim under dark text.
 * @param isDark - Whether the resolved background is dark.
 */
export const getTitleScrimColor = (isDark: boolean): string =>
  alpha(isDark ? COLORS.black : COLORS.white, TITLE_SCRIM_ALPHA)
