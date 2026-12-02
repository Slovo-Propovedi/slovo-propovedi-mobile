import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, waitFor } from '@testing-library/react-native'
import { getColors } from 'react-native-image-colors'
import { ARTWORK_PALETTE_CACHE } from 'shared/config'
import { getSharedTestCtx, mockConsole, renderHookWithProviders } from 'shared/mocks'
import { artworkPaletteCacheAtom, hydrateArtworkPaletteCache } from 'shared/model'
import { COLORS } from 'shared/ui/theme'
import { derivePaletteColors } from './paletteColors'
import { PRE_PALETTE_BACKGROUND, useArtworkPalette } from './useArtworkPalette'

const mockGetColors = jest.mocked(getColors)
const ARTWORK_URL = 'https://example.com/artwork.jpg'
const ARTWORK_UUID = '7e050797-10c8-4849-9dfb-103eac0472eb'
const STORED_ARTWORK_URL = `https://minio.example.com/files/${ARTWORK_UUID}.jpg`
const THUMBNAIL_URL = `https://minio.example.com/files/thumbs/${ARTWORK_UUID}.webp`
const BRAND_PALETTE = {
  colors: derivePaletteColors(COLORS.primary),
  dominant: COLORS.primary,
}
const PENDING_PALETTE = {
  colors: derivePaletteColors(PRE_PALETTE_BACKGROUND),
  dominant: PRE_PALETTE_BACKGROUND,
}

const seedCache = (entries: Record<string, string>) =>
  AsyncStorage.setItem(
    ARTWORK_PALETTE_CACHE,
    JSON.stringify(
      Object.fromEntries(Object.entries(entries).map(([uri, dominant]) => [uri, { dominant }])),
    ),
  )

const flushAsync = () => new Promise<void>(resolve => setTimeout(resolve, 0))

describe('useArtworkPalette', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    await AsyncStorage.clear()
    artworkPaletteCacheAtom(getSharedTestCtx(), {})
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

  test('paints the dark neutral base while a first-ever extraction is pending', async () => {
    mockGetColors.mockReturnValueOnce(new Promise(() => undefined))

    const { result } = await renderHookWithProviders(() => useArtworkPalette(ARTWORK_URL))

    expect(result.current).toEqual(PENDING_PALETTE)
  })

  test('extracts the dominant color, derives contrast colors, and caches it', async () => {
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
    await waitFor(async () => {
      expect(JSON.parse((await AsyncStorage.getItem(ARTWORK_PALETTE_CACHE)) ?? 'null')).toEqual({
        [ARTWORK_URL]: { dominant: '#f16031' },
      })
    })
  })

  test('reads the stored cover thumbnail instead of downloading the original', async () => {
    const { result } = await renderHookWithProviders(() => useArtworkPalette(STORED_ARTWORK_URL))

    await waitFor(() => {
      expect(result.current.dominant).toBe('#f16031')
    })
    expect(mockGetColors).toHaveBeenCalledWith(THUMBNAIL_URL, {
      cache: true,
      fallback: COLORS.primary,
      key: THUMBNAIL_URL,
    })
  })

  test('falls back to the full-size original when the thumbnail decode rejects', async () => {
    const { warn } = mockConsole('warn')
    mockGetColors
      .mockRejectedValueOnce(new Error('thumbnail decode failed'))
      .mockResolvedValueOnce({
        average: '#123456',
        darkMuted: '#123456',
        darkVibrant: '#123456',
        dominant: '#123456',
        lightMuted: '#123456',
        lightVibrant: '#123456',
        muted: '#123456',
        platform: 'android',
        vibrant: '#123456',
      })

    const { result } = await renderHookWithProviders(() => useArtworkPalette(STORED_ARTWORK_URL))

    await waitFor(() => {
      expect(result.current.dominant).toBe('#123456')
    })
    expect(mockGetColors.mock.calls.map(([uri]) => uri)).toEqual([
      THUMBNAIL_URL,
      STORED_ARTWORK_URL,
    ])
    expect(warn).not.toHaveBeenCalled()
  })

  test('falls back to the brand palette and warns when extraction rejects', async () => {
    const { warn } = mockConsole('warn')
    mockGetColors.mockRejectedValueOnce(new Error('CORS'))

    const { result } = await renderHookWithProviders(() => useArtworkPalette(ARTWORK_URL))

    await waitFor(() => {
      expect(warn).toHaveBeenCalled()
    })
    expect(result.current).toEqual(BRAND_PALETTE)
    expect(await AsyncStorage.getItem(ARTWORK_PALETTE_CACHE)).toBeNull()
  })

  test('returns the persisted palette immediately, with no pending frame', async () => {
    await seedCache({ [ARTWORK_URL]: '#123456' })
    await hydrateArtworkPaletteCache(getSharedTestCtx())

    const { result } = await renderHookWithProviders(() => useArtworkPalette(ARTWORK_URL))

    expect(result.current).toEqual({
      colors: derivePaletteColors('#123456'),
      dominant: '#123456',
    })
    expect(mockGetColors).not.toHaveBeenCalled()
  })

  test('upgrades pending to the persisted palette when hydration lands late', async () => {
    await seedCache({ [ARTWORK_URL]: '#123456' })
    mockGetColors.mockReturnValueOnce(new Promise(() => undefined))

    const { result } = await renderHookWithProviders(() => useArtworkPalette(ARTWORK_URL))
    expect(result.current).toEqual(PENDING_PALETTE)

    await act(async () => {
      await hydrateArtworkPaletteCache(getSharedTestCtx())
      await flushAsync()
    })

    expect(result.current.dominant).toBe('#123456')
  })

  test('keeps the last extracted color while a different artwork is extracting', async () => {
    mockGetColors.mockResolvedValueOnce({
      average: '#123456',
      darkMuted: '#123456',
      darkVibrant: '#123456',
      dominant: '#123456',
      lightMuted: '#123456',
      lightVibrant: '#123456',
      muted: '#123456',
      platform: 'android',
      vibrant: '#123456',
    })

    const { rerender, result } = await renderHookWithProviders(
      ({ artwork }: { artwork: string }) => useArtworkPalette(artwork),
      { initialProps: { artwork: ARTWORK_URL } },
    )
    await waitFor(() => expect(result.current.dominant).toBe('#123456'))

    mockGetColors.mockReturnValueOnce(new Promise(() => undefined))
    await act(async () => {
      await rerender({ artwork: STORED_ARTWORK_URL })
    })

    expect(result.current.dominant).toBe('#123456')
  })

  test('keeps the cache-hit color while a different artwork is extracting', async () => {
    await seedCache({ [ARTWORK_URL]: '#123456' })
    await hydrateArtworkPaletteCache(getSharedTestCtx())

    const { rerender, result } = await renderHookWithProviders(
      ({ artwork }: { artwork: string }) => useArtworkPalette(artwork),
      { initialProps: { artwork: ARTWORK_URL } },
    )
    expect(result.current.dominant).toBe('#123456')

    mockGetColors.mockReturnValueOnce(new Promise(() => undefined))
    await act(async () => {
      await rerender({ artwork: STORED_ARTWORK_URL })
    })

    expect(result.current.dominant).toBe('#123456')
  })
})
