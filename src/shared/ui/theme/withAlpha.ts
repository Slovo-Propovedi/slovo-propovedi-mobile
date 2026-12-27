import { type ColorValue } from 'react-native'

interface Rgba {
  alpha: number
  blue: number
  green: number
  red: number
}

const HEX_LENGTHS: Record<number, number> = { 3: 1, 6: 2, 8: 2 }

const parseHex = (hex: string): null | Rgba => {
  'worklet'
  const digits = hex.slice(1)
  const step = HEX_LENGTHS[digits.length]

  if (!step) return null

  const channels: number[] = []
  for (let index = 0; index < digits.length; index += step)
    channels.push(parseInt(digits.slice(index, index + step), 16))

  for (let index = 0; index < channels.length; index += 1)
    if (Number.isNaN(channels[index])) return null

  const [red, green, blue, alpha] = channels
  const scale = step === 1 ? 17 : 1

  return {
    alpha: alpha === undefined ? 1 : alpha / 255,
    blue: blue * scale,
    green: green * scale,
    red: red * scale,
  }
}

const parseRgb = (rgb: string): null | Rgba => {
  'worklet'
  const parts = rgb.replace(/^rgba?\(|\)$/g, '').split(',')
  const numbers: number[] = []
  for (let index = 0; index < parts.length; index += 1)
    numbers.push(Number.parseFloat(parts[index].trim()))

  if (numbers.length < 3) return null

  const [red, green, blue, alpha = 1] = numbers
  if (Number.isNaN(red) || Number.isNaN(green) || Number.isNaN(blue) || Number.isNaN(alpha))
    return null

  return { alpha, blue, green, red }
}

const parseColor = (color: ColorValue): null | Rgba => {
  'worklet'
  if (typeof color !== 'string') return null

  if (color.startsWith('#')) return parseHex(color)
  if (color.startsWith('rgb')) return parseRgb(color)

  return null
}

/**
 * Returns a color with the given alpha, for the theme's `primary` when a
 * less intense variant is needed (for example the ON track of a switch whose
 * thumb already carries the full-strength primary).
 *
 * Understands `#rgb`/`#rrggbb`/`#rrggbbaa` and `rgb()`/`rgba()` strings. Values
 * that cannot be reduced to channels (a `PlatformColor` such as Material You's
 * dynamic primary, or a named color) are returned unchanged — there is no way
 * to dim them in JS, and the full color is a safe fallback.
 * @param color - Any theme color value.
 * @param alpha - Target opacity in the 0..1 range.
 */
export function withAlpha(color: string, alpha: number): string
export function withAlpha(color: ColorValue, alpha: number): ColorValue
export function withAlpha(color: ColorValue, alpha: number): ColorValue {
  'worklet'
  const rgba = parseColor(color)

  if (!rgba) return color

  return `rgba(${rgba.red}, ${rgba.green}, ${rgba.blue}, ${alpha})`
}
