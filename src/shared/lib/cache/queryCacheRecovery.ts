import AsyncStorage from '@react-native-async-storage/async-storage'
import { evictToByteBudget, type QueryCacheIndexEntry } from './queryCacheIndex'
import { setCachedJson } from './setCachedJson'

/**
 * Frees cache space after a full-disk write so the retry can succeed: halves the
 * budget and rotates the index down to it. Without a finite budget the whole
 * cache is dropped. Returns the budget the cache must use from now on.
 * @param config - Recovery configuration.
 * @param config.budget - Current effective byte budget.
 * @param config.indexKey - Storage key holding the recent-query index.
 * @param config.parsedIndex - Index entries to shrink (oldest-first).
 */
export const freeCacheSpace = async ({
  budget,
  indexKey,
  parsedIndex,
}: {
  budget: number
  indexKey: string
  parsedIndex: QueryCacheIndexEntry[]
}): Promise<number> => {
  const nextBudget = Number.isFinite(budget) ? Math.floor(budget / 2) : budget

  if (!Number.isFinite(nextBudget)) {
    if (parsedIndex.length > 0) {
      await AsyncStorage.multiRemove(parsedIndex.map(entry => entry.key))
      await setCachedJson(indexKey, [])
    }
    return nextBudget
  }

  const { evicted, kept } = evictToByteBudget(parsedIndex, nextBudget)

  if (evicted.length > 0) await AsyncStorage.multiRemove(evicted)

  await setCachedJson(indexKey, kept)

  return nextBudget
}
