import { useEffect, useState } from 'react'
import { getColors } from 'react-native-image-colors'
import { COLORS } from 'shared/ui/theme'
import { type ArtworkPaletteColors, derivePaletteColors, pickDominantColor } from './paletteColors'

/**
 * Dark neutral base painted before the artwork palette resolves. A light theme
 * must not flash white under the hero while extraction runs, so the pending
 * state is always this dark color paired with light palette text.
 */
export const PRE_PALETTE_BACKGROUND = COLORS.black

export interface ArtworkPaletteResult {
  colors: ArtworkPaletteColors
  dominant: string
}

interface ArtworkPaletteState {
  artwork: string
  colors: ArtworkPaletteColors
  dominant: string
}

const brandPalette = (): ArtworkPaletteResult => ({
  colors: derivePaletteColors(COLORS.primary),
  dominant: COLORS.primary,
})

const pendingPalette = (): ArtworkPaletteResult => ({
  colors: derivePaletteColors(PRE_PALETTE_BACKGROUND),
  dominant: PRE_PALETTE_BACKGROUND,
})

/**
 * Extracts the artwork's dominant color and derives readable on-artwork colors.
 *
 * The result is always resolved: without artwork (or when extraction fails) it
 * is the brand orange; while a new URI is still resolving it is the dark neutral
 * base with light text, so the page never paints a white frame before the
 * palette arrives. A stale response from a previous URI (or an unmounted
 * consumer) is ignored.
 * @param artwork - Artwork URI, or `null`/`undefined` when there is no artwork.
 */
export const useArtworkPalette = (artwork: null | string | undefined): ArtworkPaletteResult => {
  const [state, setState] = useState<ArtworkPaletteState | null>(null)

  useEffect(() => {
    if (!artwork) return

    let cancelled = false

    void (async () => {
      try {
        const result = await getColors(artwork, {
          cache: true,
          fallback: COLORS.primary,
          key: artwork,
        })
        if (cancelled) return

        const dominant = pickDominantColor(result, COLORS.primary)
        setState({ artwork, colors: derivePaletteColors(dominant), dominant })
      } catch (error) {
        if (cancelled) return

        console.warn('Failed to read artwork palette', error)
        setState({ artwork, colors: derivePaletteColors(COLORS.primary), dominant: COLORS.primary })
      }
    })()

    return () => {
      cancelled = true
    }
  }, [artwork])

  if (!artwork) return brandPalette()
  if (state?.artwork !== artwork) return pendingPalette()

  return { colors: state.colors, dominant: state.dominant }
}
