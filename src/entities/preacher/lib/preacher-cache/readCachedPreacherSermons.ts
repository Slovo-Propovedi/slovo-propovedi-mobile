import { type Ctx } from '@reatom/framework'
import { getCachedJson } from 'shared/lib/cache'
import { cachedPreacherSermonsAtom } from './cachedPreacherSermonsAtom'
import {
  type CachedPreacherSermons,
  cachedPreacherSermonsSchema,
  type CachedPreacherSermonsSnapshot,
} from './cachedPreacherSermonsSchema'
import { CACHED_PREACHER_SERMONS } from './cacheKey'

const readSermonsMap = async (): Promise<CachedPreacherSermons> => {
  try {
    return (await getCachedJson(CACHED_PREACHER_SERMONS, cachedPreacherSermonsSchema)) ?? {}
  } catch (error) {
    console.error('Cached preacher sermons read failed:', error)
    return {}
  }
}

/**
 * Synchronous lookup in the warm per-uuid snapshot map, without a storage read.
 * Used on mount to render cached pages on the first frame.
 * @param ctx - Reatom context.
 * @param preacherId - Preacher uuid.
 * @returns The warmed snapshot, if any.
 */
export const peekCachedPreacherSermons = (
  ctx: Ctx,
  preacherId: string,
): CachedPreacherSermonsSnapshot | undefined => ctx.get(cachedPreacherSermonsAtom)[preacherId]

/**
 * Resolves a preacher's cached sermon snapshot by uuid.
 * The warm atom answers a repeat open without storage access; a cold read
 * parses the bounded map once and warms the atom, merging any concurrent write.
 * @param ctx - Reatom context.
 * @param preacherId - Preacher uuid.
 * @returns The stored snapshot, if any.
 */
export const readCachedPreacherSermons = async (
  ctx: Ctx,
  preacherId: string,
): Promise<CachedPreacherSermonsSnapshot | undefined> => {
  const warm = ctx.get(cachedPreacherSermonsAtom)
  if (warm[preacherId]) return warm[preacherId]

  const stored = await readSermonsMap()
  await ctx.schedule(() => {
    const current = ctx.get(cachedPreacherSermonsAtom)
    cachedPreacherSermonsAtom(ctx, { ...stored, ...current })
  })
  return stored[preacherId]
}
