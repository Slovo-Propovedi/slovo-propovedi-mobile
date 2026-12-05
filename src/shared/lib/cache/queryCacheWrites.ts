import AsyncStorage from '@react-native-async-storage/async-storage'
import { pruneStaleKeys } from './pruneStaleKeys'
import { getUtf8ByteLength, isStorageFullError } from './queryCacheIndex'
import { createQueryCacheIndexWriter } from './queryCacheIndexWriter'
import { freeCacheSpace } from './queryCacheRecovery'
import { setCachedJson } from './setCachedJson'

interface QueryCacheWritesConfig {
  byteBudget?: number
  indexKey: string
  label: string
  maxEntries: number
  prefix: string
}

/**
 * Owns the write side of a query cache: index rotation, byte budget, startup
 * prune and the SQLITE_FULL self-heal. Writes are serialized on one queue so
 * index updates never race the prune.
 * @param config - Cache write configuration.
 * @param config.byteBudget - Maximum total serialized size of indexed entries.
 * @param config.indexKey - Storage key holding the recent-query index.
 * @param config.label - Area name used in warning/error logs.
 * @param config.maxEntries - Maximum number of query keys kept in the index.
 * @param config.prefix - Storage prefix; data keys are `${prefix}:q:<query>`.
 */
export const createQueryCacheWrites = ({
  byteBudget,
  indexKey,
  label,
  maxEntries,
  prefix,
}: QueryCacheWritesConfig) => {
  const { parseIndex, write: writeIndex } = createQueryCacheIndexWriter({
    indexKey,
    label,
    maxEntries,
    prefix,
  })

  let writeQueue: Promise<void> = Promise.resolve()
  let effectiveByteBudget = byteBudget ?? Number.POSITIVE_INFINITY

  const writeEntryOnce = async (key: string, values: unknown[]): Promise<void> => {
    await setCachedJson(key, values)
    await writeIndex({ bytes: getUtf8ByteLength(JSON.stringify(values)), key }, effectiveByteBudget)
  }

  const recoverFromStorageFull = async (): Promise<void> => {
    const parsedIndex = parseIndex(await AsyncStorage.getItem(indexKey))
    if (parsedIndex === undefined) return

    effectiveByteBudget = await freeCacheSpace({
      budget: effectiveByteBudget,
      indexKey,
      parsedIndex,
    })
  }

  const writeEntry = async (key: string, values: unknown[]): Promise<void> => {
    try {
      await writeEntryOnce(key, values)
    } catch (error) {
      if (!isStorageFullError(error)) throw error

      await recoverFromStorageFull().catch(recoveryError => {
        console.warn(`Failed to free ${label} cache space:`, recoveryError)
      })

      try {
        await writeEntryOnce(key, values)
      } catch (retryError) {
        // Search/history caches are optimizations: a full device must not
        // surface an error or retry forever.
        console.warn(`${label} cache write skipped: storage is full`, retryError)
      }
    }
  }

  const enqueueWrite = (key: string, values: unknown[]): Promise<void> => {
    writeQueue = writeQueue
      .then(() => writeEntry(key, values))
      .catch(error => {
        console.error(`${label} cache write failed:`, error)
      })

    return writeQueue
  }

  // Arm the prune on the shared queue so every later write chains after it and
  // can never race the cleanup. It also heals an over-budget index from before
  // the byte budget existed.
  writeQueue = writeQueue
    .then(() => pruneStaleKeys({ byteBudget: effectiveByteBudget, indexKey, parseIndex, prefix }))
    .catch(error => {
      console.warn(`Failed to prune stale ${label} cache keys:`, error)
    })

  return { enqueueWrite }
}
