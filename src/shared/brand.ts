/**
 * Static brand accent for surfaces that must not follow the active theme.
 * Matches the theme's default primary; Material You may override
 * `COLORS.primary` at runtime, while this value stays the branded orange.
 */
export const BRAND_COLOR = '#f16031'


const BRAND_CHANNEL_TOLERANCE = 24

const parseHexChannels = (color: string): [number, number, number] | null => {
  if (!color.startsWith('#')) return null

  const digits = color.slice(1)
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

/**
 * Whether the color is the branded orange (within a small per-channel
 * tolerance). Playlist pages fall back to this background without a cover, so
 * focus rings switch to white on it.
 * @param color - Resolved background color.
 */
export const isBrandColor = (color: string): boolean => {
  if (color.toLowerCase() === BRAND_COLOR.toLowerCase()) return true

  const channels = parseHexChannels(color)
  const brandChannels = parseHexChannels(BRAND_COLOR)

  if (!channels || !brandChannels) return false

  return channels.every(
    (channel, index) => Math.abs(channel - brandChannels[index]) <= BRAND_CHANNEL_TOLERANCE,
  )
}

/**
 * Branded fallback artwork (`assets/fallback-artwork.png`), shared by the app
 * icon metadata and every placeholder surface that needs the branded image.
 * The raw Metro asset source lives here so `shared/brand` is the single source
 * of truth for brand assets; `shared/lib/app-icon` resolves it to a URI.
 */
// eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro bundler requires require() for static assets
export const BRAND_IMAGE_SOURCE = require('../../assets/fallback-artwork.png')

/**
 * BlurHash of the branded placeholder artwork (`assets/fallback-artwork.png`,
 * 1024×1024) used when an item has no cover.
 *
 * Computed once at development time, not at runtime: `sharp` decoded the PNG to
 * raw RGBA pixels and the `blurhash` encoder produced this string with 3×2
 * components. The result is hard-coded so the app never ships `sharp` or the
 * encoder; the runtime `blurhash` dependency is used to decode previews only.
 */
export const BRAND_PLACEHOLDER_BLURHASH = 'B3QqjgJT|@w^smJT'
