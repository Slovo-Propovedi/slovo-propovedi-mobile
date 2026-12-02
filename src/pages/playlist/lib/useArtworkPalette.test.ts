import { waitFor } from '@testing-library/react-native'
import { getColors } from 'react-native-image-colors'
import { mockConsole, renderHookWithProviders } from 'shared/mocks'
import { COLORS } from 'shared/ui/theme'
import { derivePaletteColors } from './paletteColors'
import { PRE_PALETTE_BACKGROUND, useArtworkPalette } from './useArtworkPalette'

const mockGetColors = jest.mocked(getColors)
const ARTWORK_URL = 'https://example.com/artwork.jpg'
const BRAND_PALETTE = {
  colors: derivePaletteColors(COLORS.primary),
  dominant: COLORS.primary,
}
const PENDING_PALETTE = {
  colors: derivePaletteColors(PRE_PALETTE_BACKGROUND),
  dominant: PRE_PALETTE_BACKGROUND,
}

describe('useArtworkPalette', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('resolves the brand palette without extraction when artwork is missing', async () => {
    const { result: nullResult } = await renderHookWithProviders(() => useArtworkPalette(null))
    const { result: undefinedResult } = await renderHookWithProviders(() =>
      useArtworkPalette(undefined),
    )

    expect(nullResult.current).toEqual(BRAND_PALETTE)
    expect(undefinedResult.current).toEqual(BRAND_PALETTE)
    expect(mockGetColors).not.toHaveBeenCalled()
  })

  test('paints the dark neutral base while extraction is still pending', async () => {
    mockGetColors.mockReturnValueOnce(new Promise(() => undefined))

    const { result } = await renderHookWithProviders(() => useArtworkPalette(ARTWORK_URL))

    expect(result.current).toEqual(PENDING_PALETTE)
  })

  test('extracts the dominant color and derives contrast colors', async () => {
    const { result } = await renderHookWithProviders(() => useArtworkPalette(ARTWORK_URL))

    await waitFor(() => {
      expect(result.current.dominant).toBe('#f16031')
    })
    expect(mockGetColors).toHaveBeenCalledWith(ARTWORK_URL, {
      cache: true,
      fallback: COLORS.primary,
      key: ARTWORK_URL,
    })
    expect(result.current.colors).toEqual({
      isDark: true,
      separator: 'rgba(255, 255, 255, 0.2)',
      text: '#ffffff',
      textMuted: 'rgba(255, 255, 255, 0.75)',
    })
  })

  test('falls back to the brand palette and warns when extraction rejects', async () => {
    const { warn } = mockConsole('warn')
    mockGetColors.mockRejectedValueOnce(new Error('CORS'))

    const { result } = await renderHookWithProviders(() => useArtworkPalette(ARTWORK_URL))

    await waitFor(() => {
      expect(warn).toHaveBeenCalled()
    })
    expect(result.current).toEqual(BRAND_PALETTE)
  })
})
