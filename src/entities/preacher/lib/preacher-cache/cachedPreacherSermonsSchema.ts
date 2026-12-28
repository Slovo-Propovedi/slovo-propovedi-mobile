import z from 'zod'
import { sermonDataSchema } from 'entities/sermon/@x/preacher'

/**
 * One accumulated sermon snapshot: loaded items plus the cursor of the next
 * page (null when the list is exhausted).
 */
const cachedPreacherSermonsSnapshotSchema = z.object({
  nextCursor: z.string().nullable(),
  sermons: z.array(sermonDataSchema),
})

/**
 * Persisted per-uuid sermon snapshots. Reading is untrusted input: every entry
 * must pass the canonical sermon schema; corrupt maps fall back to the network.
 */
export const cachedPreacherSermonsSchema = z.record(z.string(), cachedPreacherSermonsSnapshotSchema)

export type CachedPreacherSermons = z.infer<typeof cachedPreacherSermonsSchema>
export type CachedPreacherSermonsSnapshot = z.infer<typeof cachedPreacherSermonsSnapshotSchema>
