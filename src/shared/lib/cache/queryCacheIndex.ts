import z from 'zod'

export interface QueryCacheIndexEntry {
  bytes: number
  key: string
}

// Legacy indexes stored bare keys; their size is unknown until hydration reads
// the matching key. The sentinel keeps the parsed type uniform.
const UNKNOWN_BYTES = -1

const storedIndexSchema = z.array(
  z.object({ bytes: z.number().int().nonnegative(), key: z.string() }),
)

const legacyIndexSchema = z
  .array(z.string())
  .transform(keys => keys.map(key => ({ bytes: UNKNOWN_BYTES, key })))

/**
 * Parses either index format: the byte-aware one or the legacy bare-key array.
 * Legacy entries come back with `bytes: UNKNOWN_BYTES` for hydration to resolve.
 */
export const queryCacheIndexSchema = z.union([storedIndexSchema, legacyIndexSchema])

export const isUnknownSize = (entry: QueryCacheIndexEntry): boolean => entry.bytes < 0

/**
 * UTF-8 byte length of a string (the unit the AsyncStorage SQLite DB is capped
 * in). Iterates instead of using TextEncoder, which Hermes does not guarantee.
 * @param value - String to measure.
 */
export const getUtf8ByteLength = (value: string): number => {
  let bytes = 0

  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index)

    if (code < 0x80) bytes += 1
    else if (code < 0x800) bytes += 2
    else if (code >= 0xd800 && code <= 0xdbff) {
      // A surrogate pair encodes one code point in 4 bytes; skip the low half.
      bytes += 4
      index++
    } else bytes += 3
  }

  return bytes
}

/**
 * Evicts entries from the oldest end until their total serialized size fits the
 * budget. The index is ordered oldest-first, so `shift` is the FIFO rotation.
 * @param entries - Index entries in oldest-first order.
 * @param budget - Maximum total bytes; `Infinity` disables the budget.
 */
export const evictToByteBudget = (
  entries: QueryCacheIndexEntry[],
  budget: number,
): { evicted: string[]; kept: QueryCacheIndexEntry[] } => {
  const kept = [...entries]
  const evicted: string[] = []
  let total = entries.reduce((sum, entry) => sum + Math.max(entry.bytes, 0), 0)

  while (total > budget && kept.length > 0) {
    const oldest = kept.shift()

    if (!oldest) break
    total -= Math.max(oldest.bytes, 0)
    evicted.push(oldest.key)
  }

  return { evicted, kept }
}

/**
 * Appends the freshly written entry to the index and applies both limits: the
 * key-count cap, then the byte budget (oldest entries go first).
 * @param index - Current index in oldest-first order.
 * @param latestEntry - Entry written by the current operation.
 * @param limits - Key-count cap and byte budget.
 * @param limits.byteBudget - Maximum total bytes; `Infinity` disables it.
 * @param limits.maxEntries - Maximum number of indexed keys.
 */
export const applyCacheLimits = (
  index: QueryCacheIndexEntry[],
  latestEntry: QueryCacheIndexEntry,
  { byteBudget, maxEntries }: { byteBudget: number; maxEntries: number },
): { kept: QueryCacheIndexEntry[]; removedKeys: string[] } => {
  const withoutLatest = index.filter(entry => entry.key !== latestEntry.key)
  const nextIndex = [...withoutLatest, latestEntry]
  const overflowCount = Math.max(nextIndex.length - maxEntries, 0)
  const { evicted, kept } = evictToByteBudget(nextIndex.slice(overflowCount), byteBudget)

  return {
    kept,
    removedKeys: [...nextIndex.slice(0, overflowCount).map(entry => entry.key), ...evicted],
  }
}

/**
 * Detects the AsyncStorage "database full" failure, which must trigger cache
 * pruning instead of a plain write error. Android surfaces SQLite code 13.
 * @param error - Rejection value from an AsyncStorage write.
 */
export const isStorageFullError = (error: unknown): boolean => {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : ''

  const normalizedMessage = message.toLowerCase()

  if (
    normalizedMessage.includes('sqlite_full') ||
    normalizedMessage.includes('database or disk is full')
  )
    return true

  if (typeof error !== 'object' || error === null || !('code' in error)) return false

  return String(error.code) === '13'
}
