import AsyncStorage from '@react-native-async-storage/async-storage'
import { type SermonData } from 'entities/sermon'
import { CACHED_SERMON_SEARCH_INDEX } from 'shared/config'
import { mockConsole } from 'shared/mocks'
import {
  getCachedSearchResults,
  getSearchCacheKey,
  MAX_CACHED_SEARCH_QUERIES,
  SEARCH_CACHE_BYTE_BUDGET,
  setCachedSearchResults,
} from './searchCache'

const sermon: SermonData = {
  artist: 'Иван',
  artwork: 'https://example.com/a.jpg',
  audioUrl: 'https://example.com/a.mp3',
  id: '1',
  title: 'Проповедь о вере',
}

// Three entries of this size overflow the 1.5 MiB budget while two still fit,
// so writing the third must evict exactly the oldest one.
const LARGE_TITLE_LENGTH = 600_000

const makeLargeSermon = (id: string): SermonData => ({
  ...sermon,
  id,
  title: id.repeat(LARGE_TITLE_LENGTH / id.length),
})

const readIndex = async (): Promise<Array<{ bytes: number; key: string }>> =>
  JSON.parse((await AsyncStorage.getItem(CACHED_SERMON_SEARCH_INDEX)) ?? '[]')

const readIndexKeys = async (): Promise<string[]> => (await readIndex()).map(entry => entry.key)

const queryKey = (query: string): string => `cachedSermonSearch:q:${query}`

const EXISTING_CACHE_KEY = 'cachedSermonSearch:existing'
const ORPHAN_CACHE_KEY = 'cachedSermonSearch:orphan'
const CORRUPT_INDEX = 'corrupt-data'
const RETRY_QUERY = 'retry-query'

describe('searchCache', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    await AsyncStorage.clear()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  describe('getSearchCacheKey', () => {
    test('normalizes the query with trim and lowercase', () => {
      expect(getSearchCacheKey('  ВеРА ')).toBe(queryKey('вера'))
    })
  })

  describe('getCachedSearchResults', () => {
    test('returns undefined when nothing is cached for the query', async () => {
      const result = await getCachedSearchResults('вера')

      expect(result).toBeUndefined()
    })

    test('returns cached sermons written for the same normalized query', async () => {
      await setCachedSearchResults('  ВеРА ', [sermon])

      const result = await getCachedSearchResults('вера')

      expect(result).toEqual([sermon])
    })
  })

  describe('setCachedSearchResults', () => {
    test('writes sermons under the normalized query key', async () => {
      const setItemSpy = jest.spyOn(AsyncStorage, 'setItem')

      await setCachedSearchResults('  ВеРА ', [sermon])

      expect(setItemSpy).toHaveBeenCalledWith(queryKey('вера'), JSON.stringify([sermon]))
    })

    test('does not cache an empty result array', async () => {
      const setItemSpy = jest.spyOn(AsyncStorage, 'setItem')

      await setCachedSearchResults('вера', [])

      expect(setItemSpy).not.toHaveBeenCalledWith(queryKey('вера'), expect.any(String))
    })
  })

  describe('index-key collision', () => {
    test('does not let the "index" query collide with the index key', async () => {
      await setCachedSearchResults('вера', [sermon])
      await setCachedSearchResults('index', [sermon])

      const index = JSON.parse((await AsyncStorage.getItem(CACHED_SERMON_SEARCH_INDEX)) ?? '[]')

      expect(index.map((entry: { key: string }) => entry.key)).toEqual([
        queryKey('вера'),
        queryKey('index'),
      ])
      expect(await getCachedSearchResults('вера')).toEqual([sermon])
      expect(await getCachedSearchResults('index')).toEqual([sermon])
    })
  })

  describe('cache index cap', () => {
    test('tracks recent query keys in the index', async () => {
      await setCachedSearchResults('запрос-1', [sermon])

      const index = JSON.parse((await AsyncStorage.getItem(CACHED_SERMON_SEARCH_INDEX)) ?? '[]')

      expect(index.map((entry: { key: string }) => entry.key)).toEqual([queryKey('запрос-1')])
    })

    test('keeps only the newest queries and removes the oldest via multiRemove', async () => {
      for (let i = 1; i <= MAX_CACHED_SEARCH_QUERIES + 3; i++)
        await setCachedSearchResults(`запрос-${i}`, [sermon])

      const index = JSON.parse((await AsyncStorage.getItem(CACHED_SERMON_SEARCH_INDEX)) ?? '[]')
      const keys = index.map((entry: { key: string }) => entry.key)

      expect(index).toHaveLength(MAX_CACHED_SEARCH_QUERIES)
      expect(keys[0]).toBe(queryKey('запрос-4'))
      expect(keys[keys.length - 1]).toBe(queryKey(`запрос-${MAX_CACHED_SEARCH_QUERIES + 3}`))
      expect(await AsyncStorage.getItem(queryKey('запрос-1'))).toBeNull()
      expect(await AsyncStorage.getItem(queryKey('запрос-2'))).toBeNull()
      expect(await AsyncStorage.getItem(queryKey('запрос-3'))).toBeNull()
      expect(await AsyncStorage.getItem(queryKey('запрос-4'))).not.toBeNull()
      expect(
        await AsyncStorage.getItem(queryKey(`запрос-${MAX_CACHED_SEARCH_QUERIES + 3}`)),
      ).not.toBeNull()
    })

    test('removes the oldest query keys via multiRemove', async () => {
      const multiRemoveSpy = jest.spyOn(AsyncStorage, 'multiRemove')

      for (let i = 1; i <= MAX_CACHED_SEARCH_QUERIES + 2; i++)
        await setCachedSearchResults(`запрос-${i}`, [sermon])

      expect(multiRemoveSpy).toHaveBeenNthCalledWith(1, [queryKey('запрос-1')])
      expect(multiRemoveSpy).toHaveBeenNthCalledWith(2, [queryKey('запрос-2')])
    })

    test('moves an existing query to the end of the index without duplicating it', async () => {
      await setCachedSearchResults('запрос-1', [sermon])
      await setCachedSearchResults('запрос-2', [sermon])
      await setCachedSearchResults('запрос-1', [sermon])

      expect(await readIndexKeys()).toEqual([queryKey('запрос-2'), queryKey('запрос-1')])
    })
  })

  describe('byte budget', () => {
    test('evicts the oldest entry when the total size exceeds the budget', async () => {
      const largeSermons = ['a', 'b', 'c'].map(id => makeLargeSermon(id))

      for (const [index, largeSermon] of largeSermons.entries())
        await setCachedSearchResults(`запрос-${index}`, [largeSermon])

      expect(await getCachedSearchResults('запрос-0')).toBeUndefined()
      expect(await getCachedSearchResults('запрос-1')).toEqual([largeSermons[1]])
      expect(await getCachedSearchResults('запрос-2')).toEqual([largeSermons[2]])

      const index = await readIndex()

      expect(index.map(entry => entry.key)).toEqual([queryKey('запрос-1'), queryKey('запрос-2')])
      expect(index.reduce((total, entry) => total + entry.bytes, 0)).toBeLessThanOrEqual(
        SEARCH_CACHE_BYTE_BUDGET,
      )
    })

    test('retries once after SQLITE_FULL and first frees the cache', async () => {
      const warn = mockConsole('warn')
      const oldSermon = makeLargeSermon('old')
      const newSermon = makeLargeSermon('new')
      await setCachedSearchResults('old', [oldSermon])

      jest
        .spyOn(AsyncStorage, 'setItem')
        .mockRejectedValueOnce(new Error('database or disk is full (code 13 SQLITE_FULL)'))

      await setCachedSearchResults('new', [newSermon])

      expect(await getCachedSearchResults('old')).toBeUndefined()
      expect(await getCachedSearchResults('new')).toEqual([newSermon])
      expect(warn.warn).not.toHaveBeenCalled()
    })

    test('gives up silently after the retry also hits a full disk', async () => {
      const warn = mockConsole('warn')
      jest
        .spyOn(AsyncStorage, 'setItem')
        .mockRejectedValue(new Error('database or disk is full (code 13 SQLITE_FULL)'))

      await expect(setCachedSearchResults('new', [sermon])).resolves.toBeUndefined()

      expect(warn.warn).toHaveBeenCalledWith(
        expect.stringContaining('storage is full'),
        expect.any(Error),
      )
    })
  })

  describe('concurrent index updates', () => {
    test('serializes overlapping writes so both query keys stay in the index', async () => {
      await Promise.all([
        setCachedSearchResults('запрос-1', [sermon]),
        setCachedSearchResults('запрос-2', [sermon]),
      ])

      const index = await readIndex()

      expect(index.map(entry => entry.key)).toEqual(
        expect.arrayContaining([queryKey('запрос-1'), queryKey('запрос-2')]),
      )
      expect(index).toHaveLength(2)
    })
  })

  describe('corrupt index cleanup', () => {
    test('preserves latestKey and resets index to [latestKey] on corrupt index', async () => {
      await AsyncStorage.setItem('cachedSermonSearch:old-1', JSON.stringify([sermon]))
      await AsyncStorage.setItem('cachedSermonSearch:old-2', JSON.stringify([sermon]))
      await AsyncStorage.setItem(CACHED_SERMON_SEARCH_INDEX, 'not-valid-json')

      await setCachedSearchResults('new-query', [sermon])

      expect(await AsyncStorage.getItem('cachedSermonSearch:old-1')).toBeNull()
      expect(await AsyncStorage.getItem('cachedSermonSearch:old-2')).toBeNull()
      expect(await AsyncStorage.getItem(queryKey('new-query'))).not.toBeNull()
      expect(await readIndexKeys()).toEqual([queryKey('new-query')])
    })

    test('does not clean when index is valid', async () => {
      await AsyncStorage.setItem(EXISTING_CACHE_KEY, JSON.stringify([sermon]))
      await AsyncStorage.setItem(CACHED_SERMON_SEARCH_INDEX, JSON.stringify([EXISTING_CACHE_KEY]))

      await setCachedSearchResults('new-query', [sermon])

      expect(await AsyncStorage.getItem(EXISTING_CACHE_KEY)).not.toBeNull()
      expect(await AsyncStorage.getItem(queryKey('new-query'))).not.toBeNull()
    })

    test('leaves index corrupted on cleanup failure so next call retries', async () => {
      mockConsole('warn')
      await AsyncStorage.setItem(ORPHAN_CACHE_KEY, JSON.stringify([sermon]))
      await AsyncStorage.setItem(CACHED_SERMON_SEARCH_INDEX, CORRUPT_INDEX)

      jest.spyOn(AsyncStorage, 'getAllKeys').mockRejectedValueOnce(new Error('storage error'))

      await setCachedSearchResults('new-query', [sermon])

      expect(await AsyncStorage.getItem(CACHED_SERMON_SEARCH_INDEX)).toBe(CORRUPT_INDEX)

      jest.restoreAllMocks()

      await setCachedSearchResults(RETRY_QUERY, [sermon])

      expect(await AsyncStorage.getItem(ORPHAN_CACHE_KEY)).toBeNull()
      expect(await AsyncStorage.getItem(queryKey('new-query'))).toBeNull()
      expect(await AsyncStorage.getItem(queryKey(RETRY_QUERY))).not.toBeNull()
      expect(await readIndexKeys()).toEqual([queryKey(RETRY_QUERY)])
    })

    test('keeps concurrent writes alive when the index is corrupt', async () => {
      await AsyncStorage.setItem('cachedSermonSearch:stale', JSON.stringify([sermon]))
      await AsyncStorage.setItem(CACHED_SERMON_SEARCH_INDEX, CORRUPT_INDEX)

      await Promise.all([
        setCachedSearchResults('query-a', [sermon]),
        setCachedSearchResults('query-b', [sermon]),
      ])

      expect(await getCachedSearchResults('query-a')).toEqual([sermon])
      expect(await getCachedSearchResults('query-b')).toEqual([sermon])
      expect(await AsyncStorage.getItem('cachedSermonSearch:stale')).toBeNull()

      const index = await readIndex()

      expect(index.map(entry => entry.key)).toEqual(
        expect.arrayContaining([queryKey('query-a'), queryKey('query-b')]),
      )
      for (const entry of index) expect(await AsyncStorage.getItem(entry.key)).not.toBeNull()
    })
  })
})
