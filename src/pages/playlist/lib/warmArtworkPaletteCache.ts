import { type Ctx } from '@reatom/framework'
import { dynamicSectionsAtom, type SectionData } from 'entities/section'
import { mapWithYields } from 'shared/lib/utils/mapWithYields'
import {
  ARTWORK_PALETTE_CACHE_LIMIT,
  artworkPaletteCacheAtom,
  rememberArtworkPalette,
} from 'shared/model'
import { readArtworkPalette } from './readArtworkPalette'

// Two concurrent extractions: enough to fill the catalog in about a minute
// while leaving the startup network (player restore, sections refresh) and the
// image loader room. Each extraction reads the card-size thumbnail (tens of
// KB), so a stricter single download would leave most of the catalog cold.
export const ARTWORK_WARMUP_CONCURRENCY = 2

// The palette is only needed when a playlist opens, never on boot, so the
// warm-up waits for the cold-start work (JS hydration, the first screen, the
// player restore) to settle instead of competing with it.
const ARTWORK_WARMUP_DELAY_MS = 2000

let warmUpInFlight: null | Promise<void> = null

const delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

/**
 * Every distinct non-empty playlist artwork URI in the sections. Sermon
 * artworks are out of scope: the playlist page only needs playlist artwork, and
 * warming every sermon cover would flood the image loader for no visible win.
 * @param sections - Sections rendered by the Listen tab.
 */
export const collectPlaylistArtworkUris = (sections: readonly SectionData[]): string[] => {
  const uris = new Set<string>()

  for (const section of sections)
    for (const playlist of section.playlists ?? []) if (playlist.artwork) uris.add(playlist.artwork)

  return [...uris]
}

/**
 * Extracts and persists the bottom-strip palette of every known playlist
 * artwork in the background, so opening a known playlist paints its final color
 * on the first content frame instead of the dark pre-palette base while the
 * extraction runs. The sections are read when the warm-up actually runs (after
 * the startup delay), so a cache hydration landing meanwhile is still included;
 * URIs already cached at the current schema version are skipped, and concurrent
 * calls share one run. At most the free room under
 * `ARTWORK_PALETTE_CACHE_LIMIT` is warmed, so a run never churns entries the
 * LRU would evict immediately.
 *
 * Scheduling is deliberately simple: one delayed background pass with two
 * concurrent extractions, each yielding to the event loop between batches. A
 * per-artwork failure is logged and skipped — one undecodable thumbnail must
 * not abort the rest, and a failure is not cached, so the next open retries.
 * @param ctx - Reatom context shared with the startup hydration.
 * @param options - Optional overrides.
 * @param options.delayMs - Delay before the warm-up starts (tests pass `0`).
 */
export const warmArtworkPaletteCache = (
  ctx: Ctx,
  { delayMs = ARTWORK_WARMUP_DELAY_MS }: { delayMs?: number } = {},
): Promise<void> => {
  if (warmUpInFlight) return warmUpInFlight

  warmUpInFlight = (async () => {
    await delay(delayMs)

    try {
      const cached = ctx.get(artworkPaletteCacheAtom)
      // Never extract more than the LRU can keep: entries beyond the cap would
      // be evicted by the same run and wasted. The first sections' artworks win,
      // matching the order the Listen tab presents them.
      const allowance = Math.max(0, ARTWORK_PALETTE_CACHE_LIMIT - Object.keys(cached).length)
      const pending = collectPlaylistArtworkUris(ctx.get(dynamicSectionsAtom))
        .filter(uri => !cached[uri])
        .slice(0, allowance)

      await mapWithYields(
        pending,
        async uri => {
          try {
            const dominant = await readArtworkPalette(uri)
            await rememberArtworkPalette(ctx, uri, dominant)
          } catch (error) {
            console.warn('[artwork-palette] warm-up failed:', uri, error)
          }
        },
        ARTWORK_WARMUP_CONCURRENCY,
      )
    } catch (error) {
      // Startup warm-up is an optimization: it must never surface an
      // unhandled rejection at the root layout.
      console.warn('[artwork-palette] warm-up aborted:', error)
    }
  })().finally(() => {
    warmUpInFlight = null
  })

  return warmUpInFlight
}
