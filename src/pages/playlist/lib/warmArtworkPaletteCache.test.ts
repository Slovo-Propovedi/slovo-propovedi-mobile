import AsyncStorage from '@react-native-async-storage/async-storage'
import { dynamicSectionsAtom, type SectionData } from 'entities/section'
import { ARTWORK_PALETTE_CACHE } from 'shared/config'
import { getSharedTestCtx, mockConsole } from 'shared/mocks'
import {
  ARTWORK_PALETTE_CACHE_LIMIT,
  artworkPaletteCacheAtom,
  rememberArtworkPalette,
} from 'shared/model'
import { readArtworkPalette } from './readArtworkPalette'
import {
  ARTWORK_WARMUP_CONCURRENCY,
  collectPlaylistArtworkUris,
  warmArtworkPaletteCache,
} from './warmArtworkPaletteCache'

jest.mock('./readArtworkPalette', () => ({ readArtworkPalette: jest.fn() }))

const mockReadArtworkPalette = jest.mocked(readArtworkPalette)
const DOMINANT = '#123456'
const FIRST_URI = 'https://example.com/artwork-1.jpg'
const SECOND_URI = 'https://example.com/artwork-2.jpg'
const THIRD_URI = 'https://example.com/artwork-3.jpg'

const buildPlaylist = (id: string, artwork: null | string) => ({
  artwork,
  id,
  sermons: [],
  title: id,
})

const buildSection = (id: string, artworkUris: (null | string)[]): SectionData => ({
  id,
  itemsSize: 'small',
  playlists: artworkUris.map((artwork, index) => buildPlaylist(`${id}-p${index}`, artwork)),
  title: id,
  transform: 'high',
})

const storedCache = async (): Promise<null | Record<string, { dominant: string }>> =>
  JSON.parse((await AsyncStorage.getItem(ARTWORK_PALETTE_CACHE)) ?? 'null')

describe('collectPlaylistArtworkUris', () => {
  test('collects distinct non-empty playlist artworks across sections', () => {
    const sections = [
      buildSection('a', [FIRST_URI, null, '']),
      buildSection('b', [FIRST_URI, SECOND_URI]),
    ]

    expect(collectPlaylistArtworkUris(sections)).toEqual([FIRST_URI, SECOND_URI])
  })

  test('returns nothing when there are no playlists', () => {
    expect(collectPlaylistArtworkUris([buildSection('a', [])])).toEqual([])
  })
})

describe('warmArtworkPaletteCache', () => {
  beforeEach(async () => {
    const ctx = getSharedTestCtx()
    mockReadArtworkPalette.mockReset()
    artworkPaletteCacheAtom(ctx, {})
    dynamicSectionsAtom(ctx, [])
    await AsyncStorage.clear()
  })

  test('extracts every known artwork and writes the palette through', async () => {
    const ctx = getSharedTestCtx()
    dynamicSectionsAtom(ctx, [buildSection('a', [FIRST_URI, SECOND_URI])])
    mockReadArtworkPalette.mockResolvedValue(DOMINANT)

    await warmArtworkPaletteCache(ctx, { delayMs: 0 })

    expect(mockReadArtworkPalette.mock.calls.map(([uri]) => uri)).toEqual([FIRST_URI, SECOND_URI])
    expect(Object.keys(ctx.get(artworkPaletteCacheAtom))).toEqual([FIRST_URI, SECOND_URI])
    expect(await storedCache()).toEqual({
      [FIRST_URI]: { dominant: DOMINANT, version: 3 },
      [SECOND_URI]: { dominant: DOMINANT, version: 3 },
    })
  })

  test('skips artworks already in the cache', async () => {
    const ctx = getSharedTestCtx()
    await rememberArtworkPalette(ctx, FIRST_URI, '#111111')
    dynamicSectionsAtom(ctx, [buildSection('a', [FIRST_URI, SECOND_URI])])
    mockReadArtworkPalette.mockResolvedValue(DOMINANT)

    await warmArtworkPaletteCache(ctx, { delayMs: 0 })

    expect(mockReadArtworkPalette).toHaveBeenCalledTimes(1)
    expect(mockReadArtworkPalette).toHaveBeenCalledWith(SECOND_URI)
    expect(ctx.get(artworkPaletteCacheAtom)[FIRST_URI].dominant).toBe('#111111')
  })

  test(`keeps at most ${ARTWORK_WARMUP_CONCURRENCY} extractions in flight`, async () => {
    const ctx = getSharedTestCtx()
    dynamicSectionsAtom(ctx, [
      buildSection('a', [FIRST_URI, SECOND_URI, THIRD_URI, 'https://example.com/w.jpg']),
    ])

    let active = 0
    let peak = 0
    mockReadArtworkPalette.mockImplementation(async () => {
      active += 1
      peak = Math.max(peak, active)
      await Promise.resolve()
      active -= 1

      return DOMINANT
    })

    await warmArtworkPaletteCache(ctx, { delayMs: 0 })

    expect(peak).toBe(ARTWORK_WARMUP_CONCURRENCY)
    expect(mockReadArtworkPalette).toHaveBeenCalledTimes(4)
  })

  test('never warms more artwork than the cache can keep', async () => {
    const ctx = getSharedTestCtx()
    await rememberArtworkPalette(ctx, FIRST_URI, '#111111')
    dynamicSectionsAtom(ctx, [
      buildSection(
        'a',
        Array.from({ length: ARTWORK_PALETTE_CACHE_LIMIT }, (_, index) =>
          index === 0 ? FIRST_URI : `https://example.com/cap-${index}.jpg`,
        ),
      ),
    ])
    mockReadArtworkPalette.mockResolvedValue(DOMINANT)

    await warmArtworkPaletteCache(ctx, { delayMs: 0 })

    expect(mockReadArtworkPalette).toHaveBeenCalledTimes(ARTWORK_PALETTE_CACHE_LIMIT - 1)
  })

  test('shares one run between concurrent callers', async () => {
    const ctx = getSharedTestCtx()
    dynamicSectionsAtom(ctx, [buildSection('a', [FIRST_URI])])
    mockReadArtworkPalette.mockResolvedValue(DOMINANT)

    const first = warmArtworkPaletteCache(ctx, { delayMs: 0 })
    const second = warmArtworkPaletteCache(ctx, { delayMs: 0 })

    expect(second).toBe(first)
    await first
    expect(mockReadArtworkPalette).toHaveBeenCalledTimes(1)
  })

  test('reads sections when it runs, not when it is scheduled', async () => {
    const ctx = getSharedTestCtx()
    mockReadArtworkPalette.mockResolvedValue(DOMINANT)

    const warming = warmArtworkPaletteCache(ctx, { delayMs: 0 })
    // A hydration landing while the warm-up delay elapses is still warmed.
    dynamicSectionsAtom(ctx, [buildSection('a', [FIRST_URI])])
    await warming

    expect(mockReadArtworkPalette).toHaveBeenCalledWith(FIRST_URI)
  })

  test('skips a failing artwork and keeps warming the rest', async () => {
    const ctx = getSharedTestCtx()
    const { warn } = mockConsole('warn')
    dynamicSectionsAtom(ctx, [buildSection('a', [FIRST_URI, SECOND_URI])])
    mockReadArtworkPalette
      .mockRejectedValueOnce(new Error('undecodable thumbnail'))
      .mockResolvedValueOnce(DOMINANT)

    await warmArtworkPaletteCache(ctx, { delayMs: 0 })

    expect(warn).toHaveBeenCalled()
    expect(ctx.get(artworkPaletteCacheAtom)[SECOND_URI].dominant).toBe(DOMINANT)
    expect(ctx.get(artworkPaletteCacheAtom)[FIRST_URI]).toBeUndefined()
  })

  test('does nothing when there are no sections yet', async () => {
    const ctx = getSharedTestCtx()

    await warmArtworkPaletteCache(ctx, { delayMs: 0 })

    expect(mockReadArtworkPalette).not.toHaveBeenCalled()
  })
})
