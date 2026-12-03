import { type ColorValue } from 'react-native'
import { type ImageColorsResult } from 'react-native-image-colors'
import { COLORS, withAlpha } from 'shared/ui/theme'

const DARK_TEXT = '#1a1a1a'
const BRAND_CHANNEL_TOLERANCE = 24
// White is the default on artwork; dark text is the exception for clearly light
// or pastel dominants. At 0.7 #d9d9d9 (L≈0.694) still gets white while #dcdcdc
// (L≈0.716) flips to dark, so pink, orange, teal and brown dominants all keep
// white text instead of turning muddy. Derivation stays on the raw dominant: the
// blurred cover and the background keep the artwork's true colors, so no overlay
// darkens the plane under the text and the boundary needs no adjustment.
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

// Unparseable colors count as dark, so the text falls back to white — the same
// safe direction the on-artwork title halo uses.
const relativeLuminance = (hex: string): number => {
  const channels = parseHexChannels(hex)
  if (!channels) return 0

  const [red, green, blue] = channels

  return (
    0.2126 * channelToLinear(red) + 0.7152 * channelToLinear(green) + 0.0722 * channelToLinear(blue)
  )
}

/**
 * Derives readable on-artwork colors from the artwork's dominant color.
 * @param dominant - Dominant artwork color as a hex string.
 * @returns Text and separator colors plus the dark/light flag for the StatusBar.
 */
export const derivePaletteColors = (dominant: string): ArtworkPaletteColors => {
  const isDark = relativeLuminance(dominant) < LIGHT_THRESHOLD
  const text = isDark ? LIGHT_TEXT : DARK_TEXT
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

/**
 * Whether the resolved background is the brand orange. Playlists without
 * artwork, and artwork extraction that fell back to the brand color, share this
 * background; the play pill flips its contrast against it.
 *
 * Exact hex first, then a small per-channel tolerance so a segment average of
 * a mostly brand-covered area still counts as our orange (Palette and the
 * average both quantize to 8-bit channels).
 * @param dominant - Resolved background color.
 */
export const isBrandColor = (dominant: string): boolean => {
  if (dominant.toLowerCase() === COLORS.primary.toLowerCase()) return true

  const channels = parseHexChannels(dominant)
  const brandChannels = parseHexChannels(COLORS.primary)

  if (!channels || !brandChannels) return false

  return channels.every(
    (channel, index) => Math.abs(channel - brandChannels[index]) <= BRAND_CHANNEL_TOLERANCE,
  )
}

/**
 * Picks the artwork color the palette is built from.
 *
 * Android and web expose `dominant`; iOS exposes `primary`. Android `average`
 * is deliberately ignored: upstream issue #116 pulls it toward black on images
 * narrower than 500px.
 * @param result - Raw per-platform result of `getColors`.
 * @param fallback - Brand color used when the platform returned an empty value.
 */
export const pickDominantColor = (result: ImageColorsResult, fallback: string): string => {
  switch (result.platform) {
    case 'android':
    case 'web':
      return result.dominant || fallback
    case 'ios':
      return result.primary || fallback
  }

  return fallback
}
