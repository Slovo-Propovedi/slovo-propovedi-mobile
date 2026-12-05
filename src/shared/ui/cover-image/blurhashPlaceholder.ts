import { blurhashPreviewSize, blurhashToDataUri } from '../../lib/blurhash/blurhashPreview'

// The decoded preview is a small PNG data URI (~5–10 KB). Re-scrolling must not
// decode the same hash again, so the last covers stay in a bounded LRU; the
// cache only holds strings and costs about a megabyte at the ceiling.
const MAX_CACHED_PLACEHOLDERS = 128
const placeholderCache = new Map<string, null | string>()

/**
 * Cache key includes the decoded pixel size: a square tile and a portrait hero
 * need different previews of the same hash, while equal-shaped containers share
 * one decode. The key is the integer size actually decoded, not the raw float
 * aspect, so tiny layout jitter does not fragment the cache.
 * @param hash - Server-computed BlurHash.
 * @param aspectRatio - Target width divided by height.
 */
const placeholderKey = (hash: string, aspectRatio: number): string => {
  const { height, width } = blurhashPreviewSize(aspectRatio)

  return `${hash}|${width}x${height}`
}

/**
 * Decodes a cover BlurHash into a PNG data URI at the container's aspect ratio,
 * at most once per hash and shape.
 * Failures (a corrupt/unsupported hash) are cached as null too: the cover then
 * keeps the theme skeleton instead of retrying the decode on every mount.
 * @param hash - Server-computed BlurHash, or null/undefined without one.
 * @param aspectRatio - Target width divided by height, or null until measured.
 * @returns `data:image/png;base64,…` or null when there is nothing to render.
 */
export const getBlurhashPlaceholder = (
  hash: null | string | undefined,
  aspectRatio: null | number,
): null | string => {
  if (!hash || aspectRatio === null || !Number.isFinite(aspectRatio) || aspectRatio <= 0)
    return null

  const key = placeholderKey(hash, aspectRatio)

  if (placeholderCache.has(key)) {
    const cached = placeholderCache.get(key) ?? null
    // Re-insert so the least recently used entry is the eviction candidate.
    placeholderCache.delete(key)
    placeholderCache.set(key, cached)
    return cached
  }

  const placeholder = blurhashToDataUri(hash, aspectRatio)
  placeholderCache.set(key, placeholder)

  if (placeholderCache.size > MAX_CACHED_PLACEHOLDERS) {
    const oldest = placeholderCache.keys().next().value
    if (oldest !== undefined) placeholderCache.delete(oldest)
  }

  return placeholder
}
