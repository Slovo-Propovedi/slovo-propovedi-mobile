import { type Ctx } from '@reatom/framework'
import { getCachedJson } from 'shared/lib/cache'
import { type PreacherItem } from '../../model'
import { cachedPreacherIdentitiesAtom } from './cachedPreacherIdentitiesAtom'
import {
  type CachedPreacherIdentities,
  cachedPreacherIdentitiesSchema,
} from './cachedPreacherIdentitiesSchema'
import { CACHED_PREACHER_IDENTITIES, PREACHER_IDENTITY_TTL_MS } from './cacheKey'

const isFresh = (savedAt: number, now: number) => {
  const age = now - savedAt

  return age >= 0 && age < PREACHER_IDENTITY_TTL_MS
}

const toIdentity = ({ avatar, id, name }: PreacherItem): PreacherItem => ({ avatar, id, name })

const readIdentityMap = async (): Promise<CachedPreacherIdentities> => {
  try {
    return (await getCachedJson(CACHED_PREACHER_IDENTITIES, cachedPreacherIdentitiesSchema)) ?? {}
  } catch (error) {
    console.error('Cached preacher identities read failed:', error)
    return {}
  }
}

/**
 * Resolves a preacher identity by normalized artist name. A fresh warm or
 * stored entry answers without a network request; expired/corrupt entries are
 * treated as misses so the caller resolves through `GET /preachers?search=`.
 * @param ctx - Reatom context (warms the shared map on a cold read).
 * @param normalizedName - Trimmed lowercase artist name.
 * @returns The cached identity, if any fresh entry exists.
 */
export const readCachedPreacherIdentity = async (
  ctx: Ctx,
  normalizedName: string,
): Promise<PreacherItem | undefined> => {
  const warm = ctx.get(cachedPreacherIdentitiesAtom)[normalizedName]
  if (warm && isFresh(warm.savedAt, Date.now())) return toIdentity(warm)

  const stored = await readIdentityMap()
  await ctx.schedule(() => {
    const current = ctx.get(cachedPreacherIdentitiesAtom)
    cachedPreacherIdentitiesAtom(ctx, { ...stored, ...current })
  })

  const entry = stored[normalizedName]
  return entry && isFresh(entry.savedAt, Date.now()) ? toIdentity(entry) : undefined
}
