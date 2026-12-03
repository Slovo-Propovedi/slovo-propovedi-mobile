import { renderHookWithProviders } from 'shared/mocks'
import { COLORS } from 'shared/ui/theme'
import { derivePaletteColors } from './paletteColors'
import { useArtworkPalette } from './useArtworkPalette'

const BRAND_PALETTE = {
  bottomColor: COLORS.primary,
  colors: derivePaletteColors(COLORS.primary),
  primaryColor: COLORS.primary,
}

describe('useArtworkPalette', () => {
  test('uses the server-computed cover colors', async () => {
    const { result } = await renderHookWithProviders(() =>
      useArtworkPalette({ bottomColor: '#123456', primaryColor: '#abcdef' }),
    )

    expect(result.current).toEqual({
      bottomColor: '#123456',
      colors: derivePaletteColors('#123456'),
      primaryColor: '#abcdef',
    })
  })

  test('paints both colors with the brand orange when there is no cover', async () => {
    const { result: nullCover } = await renderHookWithProviders(() => useArtworkPalette(null))
    const { result: missingCover } = await renderHookWithProviders(() =>
      useArtworkPalette(undefined),
    )

    expect(nullCover.current).toEqual(BRAND_PALETTE)
    expect(missingCover.current).toEqual(BRAND_PALETTE)
  })

  test('falls back to the brand orange for colors the server has not computed yet', async () => {
    const { result } = await renderHookWithProviders(() =>
      useArtworkPalette({ bottomColor: null, primaryColor: '#abcdef' }),
    )

    expect(result.current).toEqual({
      bottomColor: COLORS.primary,
      colors: derivePaletteColors(COLORS.primary),
      primaryColor: '#abcdef',
    })
  })
})
