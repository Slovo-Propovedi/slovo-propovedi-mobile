import { getScrimmedColor } from 'shared/ui/dark-scrim'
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
 * The colors are the page background as it reads under the shared `DarkScrim`:
 * the gradient is an opaque layer above that scrim, so its solid stop must paint
 * the same scrimmed dominant the list below shows — otherwise the solid zone
 * would sit lighter than the page. No second scrim is added over the gradient.
 * @param background - Raw resolved page background (palette dominant / brand).
 */
export const getHeroGradientColors = (background: string): [string, string, string] => {
  const scrimmed = getScrimmedColor(background)

  return [alpha(scrimmed, 0), alpha(scrimmed, DOMINANT_ALPHA), scrimmed]
}
