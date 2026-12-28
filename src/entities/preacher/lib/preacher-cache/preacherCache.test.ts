import AsyncStorage from '@react-native-async-storage/async-storage'
import { createCtx } from '@reatom/framework'
import { type SermonData } from 'entities/sermon'
import { type PreacherItem } from '../../model'
import { boundedPreacherSermonsMap } from './boundedPreacherSermonsMap'
import { cachedPreacherIdentitiesAtom } from './cachedPreacherIdentitiesAtom'
import { cachedPreacherSermonsAtom } from './cachedPreacherSermonsAtom'
import {
  CACHED_PREACHER_IDENTITIES,
  CACHED_PREACHER_SERMONS,
  PREACHER_IDENTITY_TTL_MS,
} from './cacheKey'
import { readCachedPreacherIdentity } from './readCachedPreacherIdentity'
import { readCachedPreacherSermons } from './readCachedPreacherSermons'
import { writeCachedPreacherIdentity } from './writeCachedPreacherIdentity'
import { writeCachedPreacherSermons } from './writeCachedPreacherSermons'

const ARTIST_NAME = 'Иван Златоуст'
const PREACHER_ID = 'preacher-1'
const IDENTITY: PreacherItem = { avatar: null, id: PREACHER_ID, name: ARTIST_NAME }
const NORMALIZED_NAME = ARTIST_NAME.toLowerCase()

const SERMON: SermonData = {
  artist: ARTIST_NAME,
  artwork: null,
  id: 'sermon-1',
  title: 'Проповедь',
}

const buildSnapshot = (id = SERMON.id, nextCursor: null | string = null) => ({
  nextCursor,
  sermons: [{ ...SERMON, id }],
})

describe('preacher identity cache', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    await AsyncStorage.clear()
  })

  test('reads a fresh stored identity from a cold atom', async () => {
    const ctx = createCtx()
    await AsyncStorage.setItem(
      CACHED_PREACHER_IDENTITIES,
      JSON.stringify({ [NORMALIZED_NAME]: { ...IDENTITY, savedAt: Date.now() } }),
    )
    cachedPreacherIdentitiesAtom(ctx, {})

    await expect(readCachedPreacherIdentity(ctx, NORMALIZED_NAME)).resolves.toEqual(IDENTITY)
  })

  test('treats corrupt JSON as an empty identity cache', async () => {
    const ctx = createCtx()
    await AsyncStorage.setItem(CACHED_PREACHER_IDENTITIES, '{not-json')
    cachedPreacherIdentitiesAtom(ctx, {})

    await expect(readCachedPreacherIdentity(ctx, NORMALIZED_NAME)).resolves.toBeUndefined()
  })

  test('rejects entries that fail the identity schema', async () => {
    const ctx = createCtx()
    await AsyncStorage.setItem(
      CACHED_PREACHER_IDENTITIES,
      JSON.stringify({ [NORMALIZED_NAME]: { id: PREACHER_ID, savedAt: Date.now() } }),
    )
    cachedPreacherIdentitiesAtom(ctx, {})

    await expect(readCachedPreacherIdentity(ctx, NORMALIZED_NAME)).resolves.toBeUndefined()
  })

  test('treats an expired timestamp as a miss', async () => {
    const ctx = createCtx()
    await AsyncStorage.setItem(
      CACHED_PREACHER_IDENTITIES,
      JSON.stringify({
        [NORMALIZED_NAME]: { ...IDENTITY, savedAt: Date.now() - PREACHER_IDENTITY_TTL_MS - 1 },
      }),
    )
    cachedPreacherIdentitiesAtom(ctx, {})

    await expect(readCachedPreacherIdentity(ctx, NORMALIZED_NAME)).resolves.toBeUndefined()
  })

  test('writes an identity with a timestamp and warms the atom', async () => {
    const ctx = createCtx()
    await writeCachedPreacherIdentity(ctx, NORMALIZED_NAME, IDENTITY)

    const raw = await AsyncStorage.getItem(CACHED_PREACHER_IDENTITIES)
    const stored = JSON.parse(raw ?? '{}')

    expect(stored[NORMALIZED_NAME]).toMatchObject(IDENTITY)
    expect(typeof stored[NORMALIZED_NAME].savedAt).toBe('number')
    await expect(readCachedPreacherIdentity(ctx, NORMALIZED_NAME)).resolves.toEqual(IDENTITY)
  })

  test('serializes concurrent writes so neither identity is lost', async () => {
    const ctx = createCtx()
    const second = { ...IDENTITY, id: 'preacher-2', name: 'Иоанн Кронштадтский' }

    await Promise.all([
      writeCachedPreacherIdentity(ctx, NORMALIZED_NAME, IDENTITY),
      writeCachedPreacherIdentity(ctx, 'иоанн кронштадтский', second),
    ])

    await expect(readCachedPreacherIdentity(ctx, NORMALIZED_NAME)).resolves.toEqual(IDENTITY)
    await expect(readCachedPreacherIdentity(ctx, 'иоанн кронштадтский')).resolves.toEqual(second)
  })
})

describe('preacher sermons cache', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    await AsyncStorage.clear()
  })

  test('writes and reads a preacher snapshot from a cold atom', async () => {
    const ctx = createCtx()
    cachedPreacherSermonsAtom(ctx, {})
    const snapshot = buildSnapshot(SERMON.id, 'cursor-1')

    await writeCachedPreacherSermons(ctx, PREACHER_ID, snapshot)

    const cold = createCtx()
    cachedPreacherSermonsAtom(cold, {})
    await expect(readCachedPreacherSermons(cold, PREACHER_ID)).resolves.toEqual(snapshot)
  })

  test('treats corrupt JSON as an empty sermons cache', async () => {
    const ctx = createCtx()
    await AsyncStorage.setItem(CACHED_PREACHER_SERMONS, '{not-json')
    cachedPreacherSermonsAtom(ctx, {})

    await expect(readCachedPreacherSermons(ctx, PREACHER_ID)).resolves.toBeUndefined()
  })

  test('rejects snapshots that fail the sermon schema', async () => {
    const ctx = createCtx()
    await AsyncStorage.setItem(
      CACHED_PREACHER_SERMONS,
      JSON.stringify({ [PREACHER_ID]: { nextCursor: null, sermons: [{ id: 's1' }] } }),
    )
    cachedPreacherSermonsAtom(ctx, {})

    await expect(readCachedPreacherSermons(ctx, PREACHER_ID)).resolves.toBeUndefined()
  })

  test('reads a warm snapshot without touching storage', async () => {
    const ctx = createCtx()
    const snapshot = buildSnapshot()
    cachedPreacherSermonsAtom(ctx, { [PREACHER_ID]: snapshot })
    const getItem = jest.spyOn(AsyncStorage, 'getItem')

    await expect(readCachedPreacherSermons(ctx, PREACHER_ID)).resolves.toEqual(snapshot)
    expect(getItem).not.toHaveBeenCalled()
  })

  test('evicts the oldest snapshots beyond the bound', () => {
    let map = boundedPreacherSermonsMap({}, 'p1', buildSnapshot('s1'), 2)
    map = boundedPreacherSermonsMap(map, 'p2', buildSnapshot('s2'), 2)
    map = boundedPreacherSermonsMap(map, 'p3', buildSnapshot('s3'), 2)

    expect(Object.keys(map)).toEqual(['p2', 'p3'])
  })

  test('treats a re-stored preacher as the newest snapshot', () => {
    let map = boundedPreacherSermonsMap({}, 'p1', buildSnapshot('s1'), 2)
    map = boundedPreacherSermonsMap(map, 'p2', buildSnapshot('s2'), 2)
    map = boundedPreacherSermonsMap(map, 'p1', buildSnapshot('s3'), 2)

    expect(Object.keys(map)).toEqual(['p2', 'p1'])
    expect(map.p1.sermons[0].id).toBe('s3')
  })

  test('serializes concurrent writes so both preachers are retained', async () => {
    const ctx = createCtx()

    await Promise.all([
      writeCachedPreacherSermons(ctx, 'p1', buildSnapshot('s1')),
      writeCachedPreacherSermons(ctx, 'p2', buildSnapshot('s2')),
    ])

    await expect(readCachedPreacherSermons(ctx, 'p1')).resolves.toEqual(buildSnapshot('s1'))
    await expect(readCachedPreacherSermons(ctx, 'p2')).resolves.toEqual(buildSnapshot('s2'))
  })
})
