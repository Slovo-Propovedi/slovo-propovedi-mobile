/**
 * Inserts an entry into a bounded record, treating object insertion order as
 * recency: a re-inserted key moves to the end, and the oldest keys are evicted
 * once the map exceeds the limit.
 * @param entries - Current record.
 * @param key - Entry key (also the eviction identity).
 * @param value - Value to store.
 * @param maxEntries - Maximum number of kept entries.
 * @returns A new record with the entry as the newest one.
 */
export const putBoundedEntry = <Value>(
  entries: Record<string, Value>,
  key: string,
  value: Value,
  maxEntries: number,
): Record<string, Value> => {
  const next = { ...entries }
  delete next[key]
  next[key] = value

  const keys = Object.keys(next)
  const overflow = keys.length - maxEntries
  if (overflow > 0) for (const name of keys.slice(0, overflow)) delete next[name]

  return next
}
