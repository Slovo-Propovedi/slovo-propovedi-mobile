import { SEARCH_HISTORY } from 'shared/config'
import { getCachedJson, setCachedJson } from 'shared/lib/cache'
import { type SearchHistory, searchHistorySchema } from '../model/types'

let searchHistoryWriteQueue: Promise<void> = Promise.resolve()

const enqueueSearchHistoryWrite = (entries: SearchHistory): Promise<void> => {
  searchHistoryWriteQueue = searchHistoryWriteQueue
    .then(() => setCachedJson(SEARCH_HISTORY, entries))
    .catch(error => {
      // History is a non-critical convenience: a full device (SQLITE_FULL) or a
      // transient storage error must not block search or raise a red box. The
      // in-memory atom stays ahead and self-heals on the next successful write.
      console.warn('Search history write failed', error)
    })

  return searchHistoryWriteQueue
}

export const readSearchHistory = async (): Promise<SearchHistory> => {
  const result = await getCachedJson(SEARCH_HISTORY, searchHistorySchema)
  return result ?? []
}

export const writeSearchHistory = (entries: SearchHistory): Promise<void> =>
  enqueueSearchHistoryWrite(entries)
