/**
 * Static brand accent for surfaces that must not follow the active theme.
 * Matches the theme's default primary; Material You may override
 * `COLORS.primary` at runtime, while this value stays the branded orange.
 */
export const BRAND_COLOR = '#f16031'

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
