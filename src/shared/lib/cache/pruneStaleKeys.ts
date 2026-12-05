import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  evictToByteBudget,
  getUtf8ByteLength,
  isUnknownSize,
  type QueryCacheIndexEntry,
} from './queryCacheIndex'
import { setCachedJson } from './setCachedJson'

const resolveEntrySize = async (
  entry: QueryCacheIndexEntry,
): Promise<null | QueryCacheIndexEntry> => {
  if (!isUnknownSize(entry)) return entry

  const rawValue = await AsyncStorage.getItem(entry.key)

  // The data key is already gone: drop the index entry instead of keeping a
  // phantom reference that would survive future rotations.
  if (rawValue === null) return null

  return { bytes: getUtf8ByteLength(rawValue), key: entry.key }
}

/**
 * One-time startup prune: drops keys under the cache namespace that the valid
 * index does not list — including legacy `<prefix>:<query>` keys from the
 * pre-`:q:` scheme — and shrinks the index to the byte budget, healing devices
 * whose storage was already bloated before the budget existed. Returns early
 * when there is no index (fresh install: nothing is reachable) or the index is
 * corrupt (self-heal in updateIndex owns that path).
 * @param config - Prune configuration.
 * @param config.indexKey - Storage key holding the recent-query index.
 * @param config.parseIndex - Safe parser for the raw index; `undefined` means corrupt.
 * @param config.prefix - Storage prefix; data keys are `${prefix}:q:<query>`.
 * @param config.byteBudget - Maximum total size of indexed entries.
 */
export const pruneStaleKeys = async ({
  byteBudget,
  indexKey,
  parseIndex,
  prefix,
}: {
  byteBudget: number
  indexKey: string
  parseIndex: (jsonString: null | string) => QueryCacheIndexEntry[] | undefined
  prefix: string
}): Promise<void> => {
  const rawIndex = await AsyncStorage.getItem(indexKey)
  if (rawIndex === null) return

  const parsedIndex = parseIndex(rawIndex)
  if (parsedIndex === undefined) return

  const hadUnknownSizes = parsedIndex.some(isUnknownSize)
  const sizedEntries = (await Promise.all(parsedIndex.map(resolveEntrySize))).filter(
    (entry): entry is QueryCacheIndexEntry => entry !== null,
  )

  const allKeys = await AsyncStorage.getAllKeys()
  const indexedKeys = new Set(sizedEntries.map(entry => entry.key))
  const staleKeys = allKeys.filter(
    key => key.startsWith(`${prefix}:`) && key !== indexKey && !indexedKeys.has(key),
  )

  const { evicted, kept } = evictToByteBudget(sizedEntries, byteBudget)
  const removedKeys = [...staleKeys, ...evicted]

  if (removedKeys.length > 0) await AsyncStorage.multiRemove(removedKeys)

  const droppedMissingKeys = sizedEntries.length !== parsedIndex.length
  if (removedKeys.length > 0 || hadUnknownSizes || droppedMissingKeys)
    await setCachedJson(indexKey, kept)
}
