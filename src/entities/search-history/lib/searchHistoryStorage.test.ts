import AsyncStorage from '@react-native-async-storage/async-storage'
import { createCtx } from '@reatom/framework'
import { mockConsole } from 'shared/mocks'
import { commitSearchHistory } from '../model/commitSearchHistory'
import { searchHistoryAtom } from '../model/searchHistoryAtom'
import { type SearchHistory, type SearchHistoryEntry } from '../model/types'

const makeEntry = (sermonId: string, savedAt: number): SearchHistoryEntry => ({
  savedAt,
  sermon: {
    artist: 'Author',
    artwork: 'sermon.jpg',
    audioUrl: 'https://example.com/audio.mp3',
    id: sermonId,
    title: `Sermon ${sermonId}`,
  },
})

describe('search history persistence', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('warns and keeps the committed state when the write fails', async () => {
    const warn = mockConsole('warn')
    const ctx = createCtx()
    const next: SearchHistory = [makeEntry('a', 100)]
    jest
      .spyOn(AsyncStorage, 'setItem')
      .mockRejectedValueOnce(new Error('database or disk is full (code 13 SQLITE_FULL)'))

    await expect(commitSearchHistory(ctx, next)).resolves.toBeUndefined()

    expect(ctx.get(searchHistoryAtom)).toEqual(next)
    expect(warn.warn).toHaveBeenCalledWith('Search history write failed', expect.any(Error))
  })
})
