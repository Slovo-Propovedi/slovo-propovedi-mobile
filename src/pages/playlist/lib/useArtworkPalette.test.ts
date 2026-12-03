import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, waitFor } from '@testing-library/react-native'
import { ImageManipulator } from 'expo-image-manipulator'
import { getColors } from 'react-native-image-colors'
import { buildLocalPlaylist, FAVORITES_PLAYLIST } from 'entities/playlist'
import { ARTWORK_PALETTE_CACHE } from 'shared/config'
import { getSharedTestCtx, mockConsole, renderHookWithProviders } from 'shared/mocks'
import { artworkPaletteCacheAtom, hydrateArtworkPaletteCache } from 'shared/model'
import { COLORS } from 'shared/ui/theme'
import { derivePaletteColors } from './paletteColors'
import { PRE_PALETTE_BACKGROUND, useArtworkPalette } from './useArtworkPalette'

// The real loader performs a native dynamic import() that Jest's CommonJS VM
// cannot intercept. Resolve the setup mock instead so the bottom-strip path
// stays exercised.
jest.mock('./loadImageManipulator', () => ({
  loadImageManipulator: () => Promise.resolve(jest.requireMock('expo-image-manipulator')),
}))

const mockGetColors = jest.mocked(getColors)
const mockManipulate = jest.mocked(ImageManipulator.manipulate)
const manipulatorMock = jest.requireMock<{
  __resetManipulatorMock: () => void
  __setImageSize: (size: { height: number; width: number }) => void
  __setLoadError: (error: Error | null) => void
}>('expo-image-manipulator')
const ARTWORK_URL = 'https://example.com/artwork.jpg'
const ARTWORK_UUID = '7e050797-10c8-4849-9dfb-103eac0472eb'
const STORED_ARTWORK_URL = `https://minio.example.com/files/${ARTWORK_UUID}.jpg`
const THUMBNAIL_URL = `https://minio.example.com/files/thumbs/${ARTWORK_UUID}.webp`
const BOTTOM_STRIP_URI = 'file://mock/artwork-bottom-strip.png'
const BOTTOM_STRIP_KEY_SUFFIX = '#bottom-strip'
// Bump of the persisted palette-payload version that rules out pre-brand entries.
const CACHE_VERSION = 3
const androidPalette = (dominant: string, average = dominant) => ({
  average,
  darkMuted: dominant,
  darkVibrant: dominant,
  dominant,
  lightMuted: dominant,
  lightVibrant: dominant,
  muted: dominant,
  platform: 'android' as const,
  vibrant: dominant,
})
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
      Object.fromEntries(
        Object.entries(entries).map(([uri, dominant]) => [
          uri,
          { dominant, version: CACHE_VERSION },
        ]),
      ),
    ),
  )

const flushAsync = () => new Promise<void>(resolve => setTimeout(resolve, 0))

describe('useArtworkPalette', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    manipulatorMock.__resetManipulatorMock()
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

  test('treats an empty-string artwork as no artwork', async () => {
    const { result } = await renderHookWithProviders(() => useArtworkPalette(''))

    expect(result.current).toEqual(BRAND_PALETTE)
    expect(mockGetColors).not.toHaveBeenCalled()
  })

  test('paints the brand palette for a custom local playlist without artwork', async () => {
    const local = {
      id: 'custom-abcdef0123456789',
      sermonIds: [],
      sermons: [],
      title: 'Импортированный плейлист',
    }
    const { artwork } = buildLocalPlaylist(local, new Map())
    const { result } = await renderHookWithProviders(() => useArtworkPalette(artwork))

    expect(artwork).toBeNull()
    expect(result.current).toEqual(BRAND_PALETTE)
  })

  test('paints the brand palette for the favorites playlist', async () => {
    const { artwork } = buildLocalPlaylist(FAVORITES_PLAYLIST, new Map())
    const { result } = await renderHookWithProviders(() => useArtworkPalette(artwork))

    expect(artwork).toBeNull()
    expect(result.current).toEqual(BRAND_PALETTE)
  })

  test('paints the dark neutral base while a first-ever extraction is pending', async () => {
    mockGetColors.mockReturnValueOnce(new Promise(() => undefined))

    const { result } = await renderHookWithProviders(() => useArtworkPalette(ARTWORK_URL))

    expect(result.current).toEqual(PENDING_PALETTE)
  })

  test('extracts the bottom-strip dominant, derives contrast colors, and caches it', async () => {
    manipulatorMock.__setImageSize({ height: 800, width: 1000 })

    const { result } = await renderHookWithProviders(() => useArtworkPalette(ARTWORK_URL))

    await waitFor(() => {
      expect(result.current.dominant).toBe('#f16031')
    })
    expect(mockManipulate).toHaveBeenCalledWith(ARTWORK_URL)
    const context = mockManipulate.mock.results[0].value
    expect(context.crop).toHaveBeenCalledWith({
      height: 10,
      originX: 0,
      originY: 790,
      width: 1000,
    })
    expect(mockGetColors).toHaveBeenCalledWith(BOTTOM_STRIP_URI, {
      cache: true,
      fallback: COLORS.primary,
      key: `${ARTWORK_URL}${BOTTOM_STRIP_KEY_SUFFIX}`,
    })
    expect(result.current.colors).toEqual({
      isDark: true,
      separator: 'rgba(255, 255, 255, 0.2)',
      text: '#ffffff',
      textMuted: 'rgba(255, 255, 255, 0.75)',
    })
    await waitFor(async () => {
      expect(JSON.parse((await AsyncStorage.getItem(ARTWORK_PALETTE_CACHE)) ?? 'null')).toEqual({
        [ARTWORK_URL]: { dominant: '#f16031', version: CACHE_VERSION },
      })
    })
  })

  test('keeps the dark bottom edge when Android Palette falls back to brand', async () => {
    manipulatorMock.__setImageSize({ height: 800, width: 1000 })
    // Palette has no swatches for the near-black strip, so it reports the brand
    // fallback everywhere; the average carries the real dark color.
    mockGetColors
      .mockResolvedValueOnce(androidPalette(COLORS.primary, '#020300'))
      .mockResolvedValueOnce(androidPalette(COLORS.primary, '#000100'))
      .mockResolvedValueOnce(androidPalette(COLORS.primary, '#000100'))
      .mockResolvedValueOnce(androidPalette(COLORS.primary, '#000000'))

    const { result } = await renderHookWithProviders(() => useArtworkPalette(ARTWORK_URL))

    await waitFor(() => {
      expect(result.current.dominant).toBe('#000100')
    })
    expect(result.current.colors.isDark).toBe(true)
    await waitFor(async () => {
      expect(JSON.parse((await AsyncStorage.getItem(ARTWORK_PALETTE_CACHE)) ?? 'null')).toEqual({
        [ARTWORK_URL]: { dominant: '#000100', version: CACHE_VERSION },
      })
    })
  })

  test('reads the stored cover thumbnail instead of downloading the original', async () => {
    const { result } = await renderHookWithProviders(() => useArtworkPalette(STORED_ARTWORK_URL))

    await waitFor(() => {
      expect(result.current.dominant).toBe('#f16031')
    })
    expect(mockManipulate).toHaveBeenCalledWith(THUMBNAIL_URL)
    expect(mockGetColors).toHaveBeenCalledWith(BOTTOM_STRIP_URI, {
      cache: true,
      fallback: COLORS.primary,
      key: `${THUMBNAIL_URL}${BOTTOM_STRIP_KEY_SUFFIX}`,
    })
  })

  test('falls back to whole-image extraction when the strip cannot be cropped', async () => {
    const { warn } = mockConsole('warn')
    manipulatorMock.__setLoadError(new Error('decode failed'))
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

    const { result } = await renderHookWithProviders(() => useArtworkPalette(STORED_ARTWORK_URL))

    await waitFor(() => {
      expect(result.current.dominant).toBe('#123456')
    })
    expect(mockGetColors).toHaveBeenCalledWith(THUMBNAIL_URL, {
      cache: true,
      fallback: COLORS.primary,
      key: THUMBNAIL_URL,
    })
    expect(mockGetColors).not.toHaveBeenCalledWith(BOTTOM_STRIP_URI, expect.anything())
    expect(warn).not.toHaveBeenCalled()
  })

  test('falls back to the full-size original when the thumbnail decode rejects', async () => {
    const { warn } = mockConsole('warn')
    mockGetColors
      .mockRejectedValueOnce(new Error('strip decode failed'))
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
      BOTTOM_STRIP_URI,
      THUMBNAIL_URL,
      STORED_ARTWORK_URL,
    ])
    expect(warn).not.toHaveBeenCalled()
  })

  test('falls back to the brand palette and warns when extraction rejects', async () => {
    const { warn } = mockConsole('warn')
    mockGetColors.mockRejectedValueOnce(new Error('CORS')).mockRejectedValueOnce(new Error('CORS'))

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
