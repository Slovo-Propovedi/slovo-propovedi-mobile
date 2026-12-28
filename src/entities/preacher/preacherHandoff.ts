import { action, atom } from '@reatom/framework'
import { putBoundedEntry } from 'shared/lib/cache/boundedRecord'
import { type PreacherIdentity, type PreacherPressTarget } from 'shared/routing'

// The caller of a preacher navigation already holds the identity (search
// results, playlist preachers), so the preacher page can paint the hero on the
// first frame and skip the identity lookup request. The map is session-scoped
// and bounded like the playlist handoff: insertion order is recency.
const MAX_HANDOFF_PREACHERS = 8

const normalizeName = (name: string) => name.trim().toLowerCase()

export const preacherHandoffAtom = atom<Record<string, PreacherIdentity>>({}, 'preacherHandoffAtom')

/**
 * Remembers a preacher identity handed over at navigation time.
 * Re-remembering an id moves it to the newest position.
 * @param ctx - Reatom action context.
 * @param identity - Preacher identity the caller already holds in memory.
 */
export const rememberPreacherHandoff = action((ctx, identity: PreacherIdentity) => {
  const next = putBoundedEntry(
    ctx.get(preacherHandoffAtom),
    identity.id,
    identity,
    MAX_HANDOFF_PREACHERS,
  )
  preacherHandoffAtom(ctx, next)
}, 'rememberPreacherHandoff')

/**
 * Finds the handed-over identity for a preacher page target: by uuid for a
 * `preacher` target, by normalized name for an `artist` fallback target.
 * @param handoffs - Current handoff map.
 * @param target - Parsed navigation target.
 * @returns The handed-over identity, if any.
 */
export const findPreacherHandoff = (
  handoffs: Record<string, PreacherIdentity>,
  target: PreacherPressTarget,
): PreacherIdentity | undefined => {
  if ('preacher' in target) return handoffs[target.preacher]

  const normalized = normalizeName(target.artist)
  return Object.values(handoffs).find(identity => normalizeName(identity.name) === normalized)
}
