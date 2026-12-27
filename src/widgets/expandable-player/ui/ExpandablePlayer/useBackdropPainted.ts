import { useState } from 'react'
import { isValidBlurhash } from './isValidBlurhash'

/**
 * Blurhash paint gate of the player backdrop: the surface stays unpainted
 * until the blur hash is actually DISPLAYED (onLoad fires before the native
 * image paints a cached resource, which would flash the fallback slab), and
 * waits for a fresh decode when the hash changes.
 * @param blurhash - Resolved artwork BlurHash, if valid.
 */
export const useBackdropPainted = (blurhash: null | string | undefined) => {
  const validHash = isValidBlurhash(blurhash) ? blurhash : null
  const [paintedHash, setPaintedHash] = useState<null | string>(null)
  const isPainted = validHash === null || paintedHash === validHash

  return { isPainted, markPainted: () => setPaintedHash(validHash) }
}
