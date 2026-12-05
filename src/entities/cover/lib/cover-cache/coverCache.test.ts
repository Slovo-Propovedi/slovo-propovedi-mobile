import AsyncStorage from '@react-native-async-storage/async-storage'
import { createCtx } from '@reatom/framework'
import { type APITypes } from 'shared/api'
import { cachedCoversAtom, readCachedCover, writeCachedCover } from './coverCache'

const CACHED_COVERS = 'cachedCoversById'

const makeCover = (id: string): APITypes.CoverDto => ({
  blurhash: 'LEHV6nWB2yk8pyo0adR*.7kCMdnj',
  bottomColor: '#445566',
  createdAt: '2026-01-01T00:00:00.000Z',
  fileName: `${id}.jpg`,
  fileUploadedAt: null,
  fileUrl: `https://cdn.test/${id}.jpg`,
  id,
  imageHeight: 100,
  imageWidth: 200,
  label: null,
  primaryColor: '#112233',
})

describe('cover per-id cache', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    await AsyncStorage.clear()
  })

  test('reads a stored snapshot from a cold atom', async () => {
    const ctx = createCtx()
    await AsyncStorage.setItem(CACHED_COVERS, JSON.stringify({ c1: makeCover('c1') }))
    cachedCoversAtom(ctx, {})

    await expect(readCachedCover(ctx, 'c1')).resolves.toEqual(makeCover('c1'))
  })

  test('treats corrupt JSON as an empty cache', async () => {
    const ctx = createCtx()
    await AsyncStorage.setItem(CACHED_COVERS, '{not-json')
    cachedCoversAtom(ctx, {})

    await expect(readCachedCover(ctx, 'c1')).resolves.toBeUndefined()
  })

  test('rejects entries that fail the cover schema', async () => {
    const ctx = createCtx()
    await AsyncStorage.setItem(CACHED_COVERS, JSON.stringify({ c1: { id: 'c1' } }))
    cachedCoversAtom(ctx, {})

    await expect(readCachedCover(ctx, 'c1')).resolves.toBeUndefined()
  })

  test('writes a snapshot and serves the next read from the warm atom', async () => {
    const ctx = createCtx()
    cachedCoversAtom(ctx, {})

    await writeCachedCover(ctx, makeCover('c1'))

    await expect(readCachedCover(ctx, 'c1')).resolves.toEqual(makeCover('c1'))
    expect(await AsyncStorage.getItem(CACHED_COVERS)).toContain('c1')
  })

  test('evicts the oldest entries beyond the bound', async () => {
    const ctx = createCtx()

    for (let index = 0; index < 51; index += 1) await writeCachedCover(ctx, makeCover(`c${index}`))

    const stored = Object.keys(ctx.get(cachedCoversAtom))

    expect(stored).toHaveLength(50)
    expect(stored).not.toContain('c0')
    expect(stored).toContain('c50')
  })
})
