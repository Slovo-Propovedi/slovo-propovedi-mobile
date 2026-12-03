import { getColors } from 'react-native-image-colors'
import { getThumbnailUri } from 'shared/ui'
import { COLORS } from 'shared/ui/theme'
import { cropArtworkBottomStrip } from './artworkBottomStrip'
import { decideStripDominant, STRIP_SEGMENT_COUNT } from './brandStripDecision'
import { isBrandColor, pickDominantColor } from './paletteColors'

// Stable per-source key for the native colour cache: the cropped temp file gets
// a fresh name on every run, so using it as the key would never hit.
const STRIP_CACHE_KEY_SUFFIX = '#bottom-strip'
const segmentCacheKey = (source: string, index: number) => `${source}#bottom10#seg${index}`

const readColors = (uri: string, key = uri) =>
  getColors(uri, { cache: true, fallback: COLORS.primary, key })

const readDominant = async (uri: string, key = uri) =>
  pickDominantColor(await readColors(uri, key), COLORS.primary)

/**
 * One segment's representative color for the brand-area vote.
 *
 * Android `Palette` substitutes the configured fallback for a low-detail strip
 * (a near-black bottom edge yields no swatches), and that fallback is the brand
 * orange — the exact reason a dark artwork used to paint the hero orange. The
 * `average` is computed from the real pixels, so it measures how much of the
 * segment the brand color actually covers. Other platforms expose no average;
 * they keep their extracted dominant.
 * @param uri - Local URI of the saved strip segment.
 * @param key - Stable per-segment cache key.
 */
const readSegmentDominant = async (uri: string, key: string): Promise<string> => {
  const result = await readColors(uri, key)

  if (result.platform === 'android' && result.average) return result.average

  return pickDominantColor(result, COLORS.primary)
}

/**
 * Whole-image extraction, kept as the fallback for images the crop path cannot
 * handle. Reads the card-size thumbnail first (the full-size artwork would hold
 * the pending frame for 15–20 s on a cold start); custom/local URIs and a
 * thumbnail that fails to decode fall back to the original.
 * @param artwork - Artwork URI.
 */
const readWholeImageDominant = async (artwork: string): Promise<string> => {
  const thumbnail = getThumbnailUri(artwork)
  if (!thumbnail) return readDominant(artwork)

  try {
    return await readDominant(thumbnail)
  } catch {
    return readDominant(artwork)
  }
}

/**
 * Reads the three vertical thirds of the bottom strip. Only runs when the strip
 * dominant is already the brand color, so a brand-mark decision pays for the
 * extra extraction while every other artwork keeps the single-strip fast path.
 * @param source - Artwork or thumbnail URI the segments are cropped from.
 */
const readSegmentDominants = async (source: string): Promise<string[]> => {
  const dominants: string[] = []

  for (let index = 0; index < STRIP_SEGMENT_COUNT; index += 1) {
    const segment = await cropArtworkBottomStrip(source, { count: STRIP_SEGMENT_COUNT, index })
    dominants.push(await readSegmentDominant(segment, segmentCacheKey(source, index)))
  }

  return dominants
}

/**
 * Reads the artwork's palette dominant from its bottom strip, so the hero
 * gradient blends into the color the artwork actually ends with instead of
 * jumping to a whole-image dominant. A brand-colored strip is split into thirds:
 * the brand orange survives only when the mark fills the strip's majority;
 * a small brand mark yields the dominant color around it. The strip is an
 * extraction detail: the persisted cache still keys the result by the original
 * artwork URI. Any crop/extraction failure falls back to whole-image extraction;
 * the brand color at the call site remains the last resort.
 * @param artwork - Artwork URI.
 * @returns Resolved dominant hex color.
 */
export const readArtworkPalette = async (artwork: string): Promise<string> => {
  const source = getThumbnailUri(artwork) ?? artwork

  try {
    const strip = await cropArtworkBottomStrip(source)
    const stripDominant = await readDominant(strip, `${source}${STRIP_CACHE_KEY_SUFFIX}`)

    if (!isBrandColor(stripDominant)) return stripDominant

    return decideStripDominant(await readSegmentDominants(source))
  } catch {
    return readWholeImageDominant(artwork)
  }
}
