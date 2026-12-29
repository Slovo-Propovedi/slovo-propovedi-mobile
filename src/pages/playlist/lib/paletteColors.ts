import { type ColorValue } from 'react-native'
import { withAlpha } from 'shared/ui/theme'

const DARK_TEXT = '#1a1a1a'
// White is the default on an artwork color; dark text is the exception for
// clearly light or pastel backgrounds. At 0.7 #d9d9d9 (L≈0.694) still gets white
// while #dcdcdc (L≈0.716) flips to dark, so pink, orange, teal and brown
// backgrounds all keep white text instead of turning muddy. Derivation stays on
// the raw server bottom color: the blurred cover and the background keep the
// artwork's true colors, so no overlay darkens the plane under the text.
const LIGHT_THRESHOLD = 0.7
const LIGHT_TEXT = '#ffffff'
const MUTED_ALPHA = 0.75
const SEPARATOR_ALPHA = 0.2

export interface ArtworkPaletteColors {
  isDark: boolean
  separator: ColorValue
  text: string
  textMuted: ColorValue
}

const parseHexChannels = (hex: string): [number, number, number] | null => {
  if (!hex.startsWith('#')) return null

  const digits = hex.slice(1)
  if (digits.length !== 3 && digits.length !== 6) return null

  const expanded =
    digits.length === 3
      ? digits
          .split('')
          .map(digit => digit + digit)
          .join('')
      : digits
  const channels = [0, 2, 4].map(index => parseInt(expanded.slice(index, index + 2), 16))

  if (channels.some(Number.isNaN)) return null

  return [channels[0], channels[1], channels[2]]
}

const channelToLinear = (channel: number): number => {
  const value = channel / 255

  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

const channelsToLuminance = ([red, green, blue]: [number, number, number]): number =>
  0.2126 * channelToLinear(red) + 0.7152 * channelToLinear(green) + 0.0722 * channelToLinear(blue)

// Unparseable colors count as dark, so the text falls back to white — the same
// safe direction the on-artwork title halo uses.
const relativeLuminance = (hex: string): number => {
  const channels = parseHexChannels(hex)

  return channels ? channelsToLuminance(channels) : 0
}

const pickTextColor = (luminance: number): string =>
  luminance < LIGHT_THRESHOLD ? LIGHT_TEXT : DARK_TEXT

/**
 * Derives readable on-background colors from the server bottom color.
 * @param background - Page background color as a hex string.
 * @returns Text and separator colors plus the dark/light flag for the StatusBar.
 */
export const derivePaletteColors = (background: string): ArtworkPaletteColors => {
  const luminance = relativeLuminance(background)
  const isDark = luminance < LIGHT_THRESHOLD
  const text = pickTextColor(luminance)
  const withTextAlpha = (alpha: number): ColorValue => {
    const color = withAlpha(text, alpha)

    return typeof color === 'string' ? color : text
  }

  return {
    isDark,
    separator: withTextAlpha(SEPARATOR_ALPHA),
    text,
    textMuted: withTextAlpha(MUTED_ALPHA),
  }
}
