import { type Ctx } from '@reatom/framework'
import { getCachedJson, setCachedJson } from 'shared/lib/cache'
import { putBoundedEntry } from 'shared/lib/cache/boundedRecord'
import { type PreacherItem } from '../../model'
import { cachedPreacherIdentitiesAtom } from './cachedPreacherIdentitiesAtom'
import {
  type CachedPreacherIdentities,
  cachedPreacherIdentitiesSchema,
} from './cachedPreacherIdentitiesSchema'
import { CACHED_PREACHER_IDENTITIES, MAX_CACHED_PREACHER_IDENTITIES } from './cacheKey'

// Writes are serialized: back-to-back resolutions must not clobber each other's
// read-modify-write of the shared map.
let writeChain: Promise<void> = Promise.resolve()

const readIdentityMap = async (): Promise<CachedPreacherIdentities> => {
  try {
    return (await getCachedJson(CACHED_PREACHER_IDENTITIES, cachedPreacherIdentitiesSchema)) ?? {}
  } catch (error) {
    console.error('Cached preacher identities read failed:', error)
    return {}
  }
}

/**
 * Persists a resolved artist -> identity entry and warms the in-memory map.
 * Best-effort: a storage failure only logs and never blocks rendering.
 * @param ctx - Reatom context (warms the shared atom).
 * @param normalizedName - Trimmed lowercase artist name.
 * @param identity - Resolved preacher identity.
 */
export const writeCachedPreacherIdentity = (
  ctx: Ctx,
  normalizedName: string,
  identity: PreacherItem,
): Promise<void> => {
  const run = writeChain.then(async () => {
    const stored = await readIdentityMap()
    const next = putBoundedEntry(
      stored,
      normalizedName,
      { ...identity, savedAt: Date.now() },
      MAX_CACHED_PREACHER_IDENTITIES,
    )
    await setCachedJson(CACHED_PREACHER_IDENTITIES, next)
    await ctx.schedule(() => cachedPreacherIdentitiesAtom(ctx, next))
  })

  writeChain = run.catch(error => console.error('Cached preacher identity write failed:', error))

  return writeChain
}
