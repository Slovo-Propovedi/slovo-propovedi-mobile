const DARKEN_FACTOR = 0.75

// Concrete dark for input the hex parser cannot trust (`rgba()`, named colors,
// malformed hex). Returning the raw value risked handing a translucent or
// unreadable tint to the light playlist-toggle chip; a fixed dark always reads.
const FALLBACK_HEX = '#1c1c1c'

// Short hex repeats each digit (`f` → `ff`), so it expands by 17.
const HEX_SHAPES: Record<number, { scale: number; step: number }> = {
  3: { scale: 17, step: 1 },
  6: { scale: 1, step: 2 },
}

const toHexChannel = (channel: number) =>
  Math.round(channel * DARKEN_FACTOR)
    .toString(16)
    .padStart(2, '0')

/**
 * Blends a hex color toward black by a fixed factor, keeping a cover palette
 * readable on the light playlist-toggle circle (`PlayerPlaylistToggle`). Input
 * that is not 3- or 6-digit hex (or carries non-hex channels) falls back to the
 * fixed dark `#1c1c1c`, so the consumer always gets a readable color.
 * @param hex - Source color, expected as `#rgb` or `#rrggbb`.
 * @returns The darkened color in 6-digit `#rrggbb` form, or `#1c1c1c` for
 * input the parser cannot trust.
 */
export const darkenHex = (hex: string): string => {
  if (!hex.startsWith('#')) return FALLBACK_HEX

  const digits = hex.slice(1)
  const shape = HEX_SHAPES[digits.length]
  if (!shape) return FALLBACK_HEX

  const channels: number[] = []
  for (let index = 0; index < digits.length; index += shape.step)
    channels.push(parseInt(digits.slice(index, index + shape.step), 16) * shape.scale)

  if (channels.some(Number.isNaN)) return FALLBACK_HEX

  return `#${channels.map(toHexChannel).join('')}`
}
