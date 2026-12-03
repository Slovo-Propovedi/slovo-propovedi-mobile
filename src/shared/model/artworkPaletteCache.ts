import { action, atom } from '@reatom/framework'
import z from 'zod'
import { ARTWORK_PALETTE_CACHE } from '../config/cache-storage-keys'
import { getCachedJson } from '../lib/cache/getCachedJson'
import { setCachedJson } from '../lib/cache/setCachedJson'

// Bounded LRU-style cache: the least recently resolved artwork URIs are
// evicted once the map grows past the cap. 150 covers the whole known playlist
// catalog (96 distinct cover artworks today) with headroom for growth, so the
// startup palette warm-up never evicts the entries its own run just wrote. The
// stored JSON stays small (~120 bytes per entry, well under 20 KB) and is
// recomputable at any time.
export const ARTWORK_PALETTE_CACHE_LIMIT = 150

// Bumped whenever the extraction meaning changes. Version 3 stores the
// brand-mark-decided bottom-strip dominant (version 2 stored the raw strip
// dominant, where a small brand logo could win); legacy entries fail hydration
// and are re-extracted on the next visit exactly once. A bump is required
// rather than waiting for LRU write-through: cache hits skip extraction
// entirely, so old colors would otherwise never refresh.
const ARTWORK_PALETTE_CACHE_VERSION = 3

const artworkPaletteEntrySchema = z.object({
  dominant: z.string(),
  version: z.literal(ARTWORK_PALETTE_CACHE_VERSION),
})

const artworkPaletteCacheSchema = z.record(z.string(), artworkPaletteEntrySchema)

type ArtworkPaletteCache = z.infer<typeof artworkPaletteCacheSchema>

export const artworkPaletteCacheAtom = atom<ArtworkPaletteCache>({}, 'artworkPaletteCacheAtom')

// Re-inserting the URI moves it to the end of the object key order, so the
// first key is always the least recently resolved one and is dropped over cap.
const withEntry = (
  cache: ArtworkPaletteCache,
  artworkUri: string,
  dominant: string,
): ArtworkPaletteCache => {
  const next = { ...cache }
  delete next[artworkUri]
  next[artworkUri] = { dominant, version: ARTWORK_PALETTE_CACHE_VERSION }

  const keys = Object.keys(next)
  if (keys.length <= ARTWORK_PALETTE_CACHE_LIMIT) return next

  const [oldest] = keys
  delete next[oldest]

  return next
}

/**
 * Startup hydration: loads the persisted URI → dominant map before a playlist
 * screen mounts, so a known artwork paints its final color on the first frame.
 * A fresher in-memory entry (resolved while the read was in flight) wins.
 */
export const hydrateArtworkPaletteCache = action(async ctx => {
  const stored = await getCachedJson(ARTWORK_PALETTE_CACHE, artworkPaletteCacheSchema).catch(
    error => {
      console.error('[artwork-palette] cache read failed:', error)
      return undefined
    },
  )

  if (!stored) return

  await ctx.schedule(scheduledCtx => {
    artworkPaletteCacheAtom(scheduledCtx, {
      ...stored,
      ...scheduledCtx.get(artworkPaletteCacheAtom),
    })
  })
}, 'hydrateArtworkPaletteCache')

/**
 * Writes a resolved artwork palette through to the in-memory map and storage.
 * Persistence failure is logged only: the cache is an optimization, never a
 * source of truth.
 */
export const rememberArtworkPalette = action((ctx, artworkUri: string, dominant: string) => {
  const next = withEntry(ctx.get(artworkPaletteCacheAtom), artworkUri, dominant)
  artworkPaletteCacheAtom(ctx, next)

  return setCachedJson(ARTWORK_PALETTE_CACHE, next).catch((error: unknown) =>
    console.error('[artwork-palette] cache write failed:', error),
  )
}, 'rememberArtworkPalette')
