import { useAction, useAtom } from '@reatom/npm-react'
import { useEffect, useState } from 'react'
import { getColors } from 'react-native-image-colors'
import { artworkPaletteCacheAtom, rememberArtworkPalette } from 'shared/model'
import { getThumbnailUri } from 'shared/ui'
import { COLORS } from 'shared/ui/theme'
import { type ArtworkPaletteColors, derivePaletteColors, pickDominantColor } from './paletteColors'

/**
 * Dark neutral base painted before an unknown artwork's palette resolves. A
 * light theme must not flash white under the hero while extraction runs, so the
 * pending state is always this dark color paired with light palette text. Known
 * artworks never reach this state: their palette comes from the persisted cache
 * on the first frame.
 */
export const PRE_PALETTE_BACKGROUND = COLORS.black

export interface ArtworkPaletteResult {
  colors: ArtworkPaletteColors
  dominant: string
}

interface ArtworkPaletteState {
  artwork: string
  dominant: string
}

const resolvedPalette = (dominant: string): ArtworkPaletteResult => ({
  colors: derivePaletteColors(dominant),
  dominant,
})

const brandPalette = (): ArtworkPaletteResult => resolvedPalette(COLORS.primary)

const pendingPalette = (): ArtworkPaletteResult => resolvedPalette(PRE_PALETTE_BACKGROUND)

const readColors = (uri: string) =>
  getColors(uri, { cache: true, fallback: COLORS.primary, key: uri })

/**
 * Reads the palette from the card-size thumbnail: the native loader would
 * download the full-size artwork (1–1.7 MB) and leave the page on the dark
 * pending frame for 15–20 s on a cold start. The wash color difference from the
 * original is imperceptible. Custom/local URIs (no thumbnail convention) and a
 * thumbnail that fails to decode fall back to the original.
 * @param artwork - Artwork URI.
 */
const readPaletteColors = async (artwork: string) => {
  const thumbnail = getThumbnailUri(artwork)
  if (!thumbnail) return readColors(artwork)

  try {
    return await readColors(thumbnail)
  } catch {
    return readColors(artwork)
  }
}

/**
 * Extracts the artwork's dominant color and derives readable on-artwork colors.
 *
 * A URI already in the persisted cache (keyed by artwork URI, shared across
 * playlists) resolves immediately — no pending frame, no fade-in. A cache miss
 * paints the dark neutral base with light text only when nothing has resolved on
 * this mounted screen yet: an in-place switch from a resolved playlist keeps the
 * previous color until the new artwork's palette lands, so a correct background
 * never regresses to the pending black. The first encounter is then written
 * through to storage. Without artwork, or when extraction fails, the result is
 * the brand orange; failures are not persisted so a wrong fallback never sticks
 * to an artwork.
 * @param artwork - Artwork URI, or `null`/`undefined` when there is no artwork.
 */
export const useArtworkPalette = (artwork: null | string | undefined): ArtworkPaletteResult => {
  const [cache] = useAtom(artworkPaletteCacheAtom)
  const rememberPalette = useAction(rememberArtworkPalette)
  const [state, setState] = useState<ArtworkPaletteState | null>(null)
  const cached = artwork ? cache[artwork] : undefined
  const resolvedDominant =
    cached?.dominant ?? (state !== null && state.artwork === artwork ? state.dominant : undefined)
  // Last color actually painted. It keeps the page from regressing to the dark
  // pending base when a mounted screen switches to an uncached artwork (App Link
  // / in-place playlist switch): the old color stays until the new palette
  // resolves, then the usual crossfade runs color-to-color, never through black.
  const [lastResolvedDominant, setLastResolvedDominant] = useState<null | string>(null)

  // Derived state updated during render (React's "adjust state on prop change"
  // pattern): the first render with a resolved palette stores it synchronously,
  // so a later render for a different, still-pending artwork already has it.
  if (resolvedDominant !== undefined && resolvedDominant !== lastResolvedDominant)
    setLastResolvedDominant(resolvedDominant)

  useEffect(() => {
    if (!artwork || cached) return

    let cancelled = false

    void (async () => {
      try {
        const result = await readPaletteColors(artwork)
        if (cancelled) return

        const dominant = pickDominantColor(result, COLORS.primary)
        setState({ artwork, dominant })
        void rememberPalette(artwork, dominant)
      } catch (error) {
        if (cancelled) return

        console.warn('Failed to read artwork palette', error)
        // Deliberately not cached: persisting the brand fallback would pin a
        // wrong color to this artwork forever, so the next visit retries.
        setState({ artwork, dominant: COLORS.primary })
      }
    })()

    return () => {
      cancelled = true
    }
  }, [artwork, cached, rememberPalette])

  if (!artwork) return brandPalette()
  if (resolvedDominant !== undefined) return resolvedPalette(resolvedDominant)
  if (lastResolvedDominant !== null) return resolvedPalette(lastResolvedDominant)

  return pendingPalette()
}
