import AsyncStorage from '@react-native-async-storage/async-storage'
import { getParseJsonWithSchema } from '../../model/getParseJsonWithSchema'
import {
  applyCacheLimits,
  type QueryCacheIndexEntry,
  queryCacheIndexSchema,
} from './queryCacheIndex'
import { setCachedJson } from './setCachedJson'

interface QueryCacheIndexWriterConfig {
  indexKey: string
  label: string
  maxEntries: number
  prefix: string
}

/**
 * Writes the query-cache index: appends the fresh entry, rotates the oldest and
 * self-heals a corrupt index by clearing orphaned keys.
 * @param config - Index writer configuration.
 * @param config.indexKey - Storage key holding the recent-query index.
 * @param config.label - Area name used in warning logs.
 * @param config.maxEntries - Maximum number of query keys kept in the index.
 * @param config.prefix - Storage prefix; data keys are `${prefix}:q:<query>`.
 */
export const createQueryCacheIndexWriter = ({
  indexKey,
  label,
  maxEntries,
  prefix,
}: QueryCacheIndexWriterConfig) => {
  const parseIndex = getParseJsonWithSchema(queryCacheIndexSchema)

  // Removes every key under the cache namespace except the index and the freshly
  // written key. Also clears legacy `<prefix>:<query>` keys from before the `:q:`
  // scheme, so the migration leaves no stale entries behind.
  const cleanOrphanedKeys = async (excludeKey: string): Promise<void> => {
    const allKeys = await AsyncStorage.getAllKeys()
    const orphanedKeys = allKeys.filter(
      key => key.startsWith(`${prefix}:`) && key !== indexKey && key !== excludeKey,
    )
    if (orphanedKeys.length === 0) return
    await AsyncStorage.multiRemove(orphanedKeys)
  }

  const write = async (latestEntry: QueryCacheIndexEntry, byteBudget: number): Promise<void> => {
    const rawIndex = await AsyncStorage.getItem(indexKey)
    const parsedIndex = parseIndex(rawIndex)

    if (rawIndex !== null && parsedIndex === undefined) {
      let cleanupSucceeded = true
      await cleanOrphanedKeys(latestEntry.key).catch(error => {
        console.warn(`Failed to clean orphaned ${label} cache keys:`, error)
        cleanupSucceeded = false
      })
      if (cleanupSucceeded) await setCachedJson(indexKey, [latestEntry])
      return
    }

    const { kept, removedKeys } = applyCacheLimits(parsedIndex ?? [], latestEntry, {
      byteBudget,
      maxEntries,
    })

    if (removedKeys.length > 0) await AsyncStorage.multiRemove(removedKeys)

    await setCachedJson(indexKey, kept)
  }

  return { parseIndex, write }
}
