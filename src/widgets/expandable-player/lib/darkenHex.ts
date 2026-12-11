const DARKEN_FACTOR = 0.75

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
 * Blends a hex color toward black by a fixed factor, keeping the cover palette
 * readable on the light playlist-toggle circle. Values that are not 3- or
 * 6-digit hex (or carry non-hex channels) are returned unchanged — the honest
 * fallback is the color the caller already had.
 * @param hex - Source color, expected as `#rgb` or `#rrggbb`.
 * @returns The darkened color in 6-digit `#rrggbb` form, or the input unchanged.
 */
export const darkenHex = (hex: string): string => {
  if (!hex.startsWith('#')) return hex

  const digits = hex.slice(1)
  const shape = HEX_SHAPES[digits.length]
  if (!shape) return hex

  const channels: number[] = []
  for (let index = 0; index < digits.length; index += shape.step)
    channels.push(parseInt(digits.slice(index, index + shape.step), 16) * shape.scale)

  if (channels.some(Number.isNaN)) return hex

  return `#${channels.map(toHexChannel).join('')}`
}
