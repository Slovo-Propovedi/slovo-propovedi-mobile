import { getColors } from 'react-native-image-colors'
import { getThumbnailUri } from 'shared/ui'
import { COLORS } from 'shared/ui/theme'
import { cropArtworkBottomStrip } from './artworkBottomStrip'

// Stable per-source key for the native colour cache: the cropped temp file gets
// a fresh name on every run, so using it as the key would never hit.
const STRIP_CACHE_KEY_SUFFIX = '#bottom-strip'

const readColors = (uri: string, key = uri) =>
  getColors(uri, { cache: true, fallback: COLORS.primary, key })

/**
 * Whole-image extraction, kept as the fallback for images the crop path cannot
 * handle. Reads the card-size thumbnail first (the full-size artwork would hold
 * the pending frame for 15–20 s on a cold start); custom/local URIs and a
 * thumbnail that fails to decode fall back to the original.
 * @param artwork - Artwork URI.
 */
const readWholeImageColors = async (artwork: string) => {
  const thumbnail = getThumbnailUri(artwork)
  if (!thumbnail) return readColors(artwork)

  try {
    return await readColors(thumbnail)
  } catch {
    return readColors(artwork)
  }
}

/**
 * Reads the artwork's palette from its bottom strip, so the hero gradient
 * blends into the color the artwork actually ends with instead of jumping to a
 * whole-image dominant. The strip is an extraction detail: the persisted cache
 * still keys the result by the original artwork URI. Any crop/extraction
 * failure falls back to whole-image extraction, then to the brand color at the
 * call site.
 * @param artwork - Artwork URI.
 */
export const readArtworkPalette = async (artwork: string) => {
  const source = getThumbnailUri(artwork) ?? artwork

  try {
    const strip = await cropArtworkBottomStrip(source)
    return await readColors(strip, `${source}${STRIP_CACHE_KEY_SUFFIX}`)
  } catch {
    return readWholeImageColors(artwork)
  }
}
