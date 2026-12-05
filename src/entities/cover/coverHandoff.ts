import { action, atom } from '@reatom/framework'
import { type APITypes } from 'shared/api'
import { putBoundedEntry } from 'shared/lib/cache/boundedRecord'

// The covers catalog already holds the full CoverDto at tap time, so the edit
// screen can render every known field on the first frame instead of resolving
// the id again. The map is session-scoped and bounded like the playlist
// handoff: opening many covers must not grow it without limit.
const MAX_HANDOFF_COVERS = 8

export const coverHandoffAtom = atom<Record<string, APITypes.CoverDto>>({}, 'coverHandoffAtom')

/**
 * Remembers a cover handed over at navigation time. Re-remembering an id moves
 * it to the newest position.
 * @param ctx - Reatom action context.
 * @param cover - Cover the caller already holds in memory.
 */
export const rememberCoverHandoff = action((ctx, cover: APITypes.CoverDto) => {
  coverHandoffAtom(
    ctx,
    putBoundedEntry(ctx.get(coverHandoffAtom), cover.id, cover, MAX_HANDOFF_COVERS),
  )
}, 'rememberCoverHandoff')

/**
 * Forgets a handed-over cover once its absence is confirmed (404 on the fresh
 * fetch), so a later deep link cannot render a deleted snapshot.
 * @param ctx - Reatom action context.
 * @param coverId - Id whose snapshot must be dropped.
 */
export const forgetCoverHandoff = action((ctx, coverId: string) => {
  const current = ctx.get(coverHandoffAtom)
  if (!(coverId in current)) return

  const next = { ...current }
  delete next[coverId]
  coverHandoffAtom(ctx, next)
}, 'forgetCoverHandoff')
