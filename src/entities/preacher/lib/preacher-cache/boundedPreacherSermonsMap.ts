import { putBoundedEntry } from 'shared/lib/cache/boundedRecord'
import {
  type CachedPreacherSermons,
  type CachedPreacherSermonsSnapshot,
} from './cachedPreacherSermonsSchema'

/**
 * Inserts a preacher sermon snapshot into the bounded map, treating insertion
 * order as recency: the re-inserted key moves to the end and the oldest keys
 * are evicted once the map exceeds the limit.
 * @param preachers - Current snapshot map.
 * @param preacherId - Preacher uuid.
 * @param snapshot - Accumulated sermon snapshot.
 * @param maxEntries - Maximum number of kept preachers.
 * @returns A new map with the snapshot as the newest entry.
 */
export const boundedPreacherSermonsMap = (
  preachers: CachedPreacherSermons,
  preacherId: string,
  snapshot: CachedPreacherSermonsSnapshot,
  maxEntries: number,
): CachedPreacherSermons => putBoundedEntry(preachers, preacherId, snapshot, maxEntries)
