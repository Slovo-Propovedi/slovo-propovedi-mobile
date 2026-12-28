import { type Ctx } from '@reatom/framework'
import { getCachedJson, setCachedJson } from 'shared/lib/cache'
import { boundedPreacherSermonsMap } from './boundedPreacherSermonsMap'
import { cachedPreacherSermonsAtom } from './cachedPreacherSermonsAtom'
import {
  type CachedPreacherSermons,
  cachedPreacherSermonsSchema,
  type CachedPreacherSermonsSnapshot,
} from './cachedPreacherSermonsSchema'
import { CACHED_PREACHER_SERMONS, MAX_CACHED_PREACHER_SERMONS } from './cacheKey'

// Writes are serialized: two preachers loaded back-to-back must not clobber
// each other's read-modify-write of the shared map.
let writeChain: Promise<void> = Promise.resolve()

const readSermonsMap = async (): Promise<CachedPreacherSermons> => {
  try {
    return (await getCachedJson(CACHED_PREACHER_SERMONS, cachedPreacherSermonsSchema)) ?? {}
  } catch (error) {
    console.error('Cached preacher sermons read failed:', error)
    return {}
  }
}

/**
 * Persists a preacher's accumulated sermon snapshot and warms the in-memory map.
 * Best-effort: a storage failure only logs and never blocks rendering.
 * @param ctx - Reatom context (warms the shared atom).
 * @param preacherId - Preacher uuid.
 * @param snapshot - Loaded sermons with the next-page cursor.
 */
export const writeCachedPreacherSermons = (
  ctx: Ctx,
  preacherId: string,
  snapshot: CachedPreacherSermonsSnapshot,
): Promise<void> => {
  const run = writeChain.then(async () => {
    const stored = await readSermonsMap()
    const next = boundedPreacherSermonsMap(
      stored,
      preacherId,
      snapshot,
      MAX_CACHED_PREACHER_SERMONS,
    )
    await setCachedJson(CACHED_PREACHER_SERMONS, next)
    await ctx.schedule(() => cachedPreacherSermonsAtom(ctx, next))
  })

  writeChain = run.catch(error => console.error('Cached preacher sermons write failed:', error))

  return writeChain
}
