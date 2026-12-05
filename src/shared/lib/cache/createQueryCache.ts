import type z from 'zod'
import { getCachedJson } from './getCachedJson'
import { createQueryCacheWrites } from './queryCacheWrites'

const normalizeQuery = (query: string): string => query.trim().toLowerCase()

/**
 * Storage key for one query's cached entries. Data keys use a separate `:q:`
 * namespace so a query literally named "index" cannot collide with the index key.
 * @param prefix - Cache prefix (e.g. `cachedSermonSearch`).
 * @param query - Raw query; trimmed and lowercased.
 */
export const getQueryCacheKey = (prefix: string, query: string): string =>
  `${prefix}:q:${normalizeQuery(query)}`

/**
 * Creates a per-query cache: bounded recent-query index, serialized writes and
 * self-healing cleanup when the index is corrupt. Generic over the entry type.
 * @param config - Cache configuration.
 * @param config.byteBudget - Maximum total serialized size of indexed entries
 * (AsyncStorage's SQLite DB is size-capped, so key count alone is not enough).
 * @param config.indexKey - Storage key holding the recent-query index.
 * @param config.label - Area name used in warning/error logs.
 * @param config.maxEntries - Maximum number of query keys kept in the index.
 * @param config.prefix - Storage prefix; data keys are `${prefix}:q:<query>`.
 * @param config.schema - Trusted schema validating entries at the read boundary.
 */
export const createQueryCache = <T>({
  byteBudget,
  indexKey,
  label,
  maxEntries,
  prefix,
  schema,
}: {
  byteBudget?: number
  indexKey: string
  label: string
  maxEntries: number
  prefix: string
  schema: z.ZodType<T[]>
}) => {
  const { enqueueWrite } = createQueryCacheWrites({
    byteBudget,
    indexKey,
    label,
    maxEntries,
    prefix,
  })

  return {
    get: (query: string): Promise<T[] | undefined> =>
      getCachedJson(getQueryCacheKey(prefix, query), schema),
    // Empty arrays are skipped; the promise never rejects (failures are logged
    // inside the write queue).
    set: async (query: string, values: T[]): Promise<void> => {
      if (values.length === 0) return

      await enqueueWrite(getQueryCacheKey(prefix, query), values)
    },
  }
}
