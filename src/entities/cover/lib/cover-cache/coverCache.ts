import { atom, type Ctx } from '@reatom/framework'
import z from 'zod'
import { type APITypes } from 'shared/api'
import { putBoundedEntry } from 'shared/lib/cache/boundedRecord'
import { getCachedJson } from 'shared/lib/cache/getCachedJson'
import { setCachedJson } from 'shared/lib/cache/setCachedJson'

const CACHED_COVERS = 'cachedCoversById'
// One snapshot per opened cover, bounded like the playlist per-id cache: the
// map keeps the last N opened covers and evicts the oldest first.
const MAX_CACHED_COVERS = 50

// Stored snapshots are untrusted legacy input: every entry passes the server
// CoverDto shape before it may render.
const coverDtoSchema = z.object({
  blurhash: z.string().nullable(),
  bottomColor: z.string().nullable(),
  createdAt: z.string(),
  fileName: z.string(),
  fileUploadedAt: z.string().nullable(),
  fileUrl: z.string(),
  id: z.string(),
  imageHeight: z.number().nullable(),
  imageWidth: z.number().nullable(),
  label: z.string().nullable(),
  primaryColor: z.string().nullable(),
})
const cachedCoversSchema = z.record(z.string(), coverDtoSchema)

type CachedCovers = z.infer<typeof cachedCoversSchema>

// Warm in-memory copy: a repeat open in the same session reads it without
// touching AsyncStorage.
export const cachedCoversAtom = atom<CachedCovers>({}, 'cachedCoversAtom')

const readCachedCovers = async (): Promise<CachedCovers> => {
  try {
    return (await getCachedJson(CACHED_COVERS, cachedCoversSchema)) ?? {}
  } catch (error) {
    console.error('Cached covers read failed:', error)
    return {}
  }
}

/**
 * Resolves a single cover snapshot by id.
 *
 * The warm atom answers a repeat open without any storage access; a cold read
 * parses the bounded map once and warms the atom.
 * @param ctx - Reatom context.
 * @param coverId - Cover id to look up.
 * @returns The stored snapshot, if any.
 */
export const readCachedCover = async (
  ctx: Ctx,
  coverId: string,
): Promise<APITypes.CoverDto | undefined> => {
  const warm = ctx.get(cachedCoversAtom)
  if (warm[coverId]) return warm[coverId]

  const stored = await readCachedCovers()
  await ctx.schedule(() => cachedCoversAtom(ctx, stored))
  return stored[coverId]
}

// Writes are serialized: two covers resolved back-to-back must not clobber each
// other's read-modify-write of the shared map.
let writeChain: Promise<void> = Promise.resolve()

/**
 * Persists a cover snapshot and warms the in-memory map. Used on every
 * successful fresh fetch, so the next open renders instantly. The write is
 * best-effort: a storage failure only logs and never blocks rendering.
 * @param ctx - Reatom context (warms the shared atom).
 * @param cover - Cover snapshot to store.
 */
export const writeCachedCover = (ctx: Ctx, cover: APITypes.CoverDto): Promise<void> => {
  const run = writeChain.then(async () => {
    const stored = await readCachedCovers()
    const next = putBoundedEntry(stored, cover.id, cover, MAX_CACHED_COVERS)
    await setCachedJson(CACHED_COVERS, next)
    await ctx.schedule(() => cachedCoversAtom(ctx, next))
  })

  writeChain = run.catch(error => console.error('Cached cover write failed:', error))

  return writeChain
}
