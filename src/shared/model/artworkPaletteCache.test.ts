import AsyncStorage from '@react-native-async-storage/async-storage'
import { createCtx } from '@reatom/framework'
import { ARTWORK_PALETTE_CACHE } from '../config/cache-storage-keys'
import {
  ARTWORK_PALETTE_CACHE_LIMIT,
  artworkPaletteCacheAtom,
  hydrateArtworkPaletteCache,
  rememberArtworkPalette,
} from './artworkPaletteCache'

const DOMINANT = '#123456'
// Bump of the persisted palette-payload version that rules out pre-brand entries.
const CACHE_VERSION = 3 as const
const entry = (dominant: string) => ({ dominant, version: CACHE_VERSION })
const uri = (index: number) => `https://example.com/artwork-${index}.jpg`

const readStoredCache = async () =>
  JSON.parse((await AsyncStorage.getItem(ARTWORK_PALETTE_CACHE)) ?? 'null')

describe('artworkPaletteCache', () => {
  beforeEach(async () => {
    await AsyncStorage.clear()
  })

  test('writes a resolved dominant through to the atom and storage', async () => {
    const ctx = createCtx()

    await rememberArtworkPalette(ctx, uri(1), DOMINANT)

    expect(ctx.get(artworkPaletteCacheAtom)).toEqual({ [uri(1)]: entry(DOMINANT) })
    expect(await readStoredCache()).toEqual({ [uri(1)]: entry(DOMINANT) })
  })

  test('evicts the least recently resolved entry once the cap is exceeded', async () => {
    const ctx = createCtx()

    for (let index = 0; index <= ARTWORK_PALETTE_CACHE_LIMIT; index += 1)
      await rememberArtworkPalette(ctx, uri(index), DOMINANT)

    const cache = ctx.get(artworkPaletteCacheAtom)
    expect(Object.keys(cache)).toHaveLength(ARTWORK_PALETTE_CACHE_LIMIT)
    expect(cache[uri(0)]).toBeUndefined()
    expect(cache[uri(ARTWORK_PALETTE_CACHE_LIMIT)]).toEqual(entry(DOMINANT))
  })

  test('re-resolving an entry refreshes its recency', async () => {
    const ctx = createCtx()

    for (let index = 0; index < ARTWORK_PALETTE_CACHE_LIMIT; index += 1)
      await rememberArtworkPalette(ctx, uri(index), DOMINANT)

    await rememberArtworkPalette(ctx, uri(0), DOMINANT)
    await rememberArtworkPalette(ctx, uri(ARTWORK_PALETTE_CACHE_LIMIT), DOMINANT)

    const cache = ctx.get(artworkPaletteCacheAtom)
    expect(cache[uri(0)]).toEqual(entry(DOMINANT))
    expect(cache[uri(1)]).toBeUndefined()
  })

  test('hydrates the persisted map into the atom', async () => {
    await AsyncStorage.setItem(ARTWORK_PALETTE_CACHE, JSON.stringify({ [uri(1)]: entry(DOMINANT) }))
    const ctx = createCtx()

    await hydrateArtworkPaletteCache(ctx)

    expect(ctx.get(artworkPaletteCacheAtom)).toEqual({ [uri(1)]: entry(DOMINANT) })
  })

  test('drops whole-image entries written before the bottom-strip version', async () => {
    await AsyncStorage.setItem(
      ARTWORK_PALETTE_CACHE,
      JSON.stringify({ [uri(1)]: { dominant: DOMINANT } }),
    )
    const ctx = createCtx()

    await hydrateArtworkPaletteCache(ctx)

    expect(ctx.get(artworkPaletteCacheAtom)).toEqual({})
  })

  test('drops bottom-strip entries written before the brand-mark decision', async () => {
    await AsyncStorage.setItem(
      ARTWORK_PALETTE_CACHE,
      JSON.stringify({ [uri(1)]: { dominant: '#f16031', version: 2 } }),
    )
    const ctx = createCtx()

    await hydrateArtworkPaletteCache(ctx)

    expect(ctx.get(artworkPaletteCacheAtom)).toEqual({})
  })

  test('keeps a fresher in-memory entry when hydration reads the same URI', async () => {
    await AsyncStorage.setItem(ARTWORK_PALETTE_CACHE, JSON.stringify({ [uri(1)]: entry(DOMINANT) }))
    const ctx = createCtx()
    artworkPaletteCacheAtom(ctx, { [uri(1)]: entry('#abcdef') })

    await hydrateArtworkPaletteCache(ctx)

    expect(ctx.get(artworkPaletteCacheAtom)[uri(1)]).toEqual(entry('#abcdef'))
  })
})
