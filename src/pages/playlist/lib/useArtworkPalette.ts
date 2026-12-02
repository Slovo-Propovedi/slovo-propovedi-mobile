import { useEffect, useState } from 'react'
import { getColors } from 'react-native-image-colors'
import { COLORS } from 'shared/ui/theme'
import { type ArtworkPaletteColors, derivePaletteColors, pickDominantColor } from './paletteColors'

export interface ArtworkPaletteResult {
  colors: ArtworkPaletteColors | null
  dominant: null | string
}

interface ArtworkPaletteState {
  artwork: string
  colors: ArtworkPaletteColors
  dominant: string
}

const emptyPalette = (): ArtworkPaletteResult => ({ colors: null, dominant: null })

/**
 * Extracts the artwork's dominant color and derives readable on-artwork colors.
 *
 * The result is keyed by the artwork URI: while a new URI is being resolved the
 * hook returns `null`s, and a stale response from a previous URI (or an
 * unmounted consumer) is ignored. Consumers fall back to theme colors when the
 * palette is `null`.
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
      }
    })()

    return () => {
      cancelled = true
    }
  }, [artwork])

  if (!artwork || state?.artwork !== artwork) return emptyPalette()

  return { colors: state.colors, dominant: state.dominant }
}
