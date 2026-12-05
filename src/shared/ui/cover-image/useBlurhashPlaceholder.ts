import { useMemo } from 'react'
import { getBlurhashPlaceholder } from './blurhashPlaceholder'

/**
 * Decoded BlurHash background for a cover that is still waiting for its image.
 * Decoding runs synchronously in the first render, so the container is never
 * grey while a decodable hash exists; it is skipped while `enabled` is false
 * (the real image is already on screen or the cover is still far from the
 * viewport) or the container aspect is not measured yet, so scrolling past
 * remembered covers costs nothing.
 * @param hash - Server-computed BlurHash, or null/undefined without one.
 * @param enabled - Whether the placeholder would actually be visible.
 * @param aspectRatio - Target width divided by height, or null until measured.
 */
export const useBlurhashPlaceholder = (
  hash: null | string | undefined,
  enabled: boolean,
  aspectRatio: null | number,
): null | string =>
  useMemo(
    () => (enabled ? getBlurhashPlaceholder(hash, aspectRatio) : null),
    [aspectRatio, enabled, hash],
  )
