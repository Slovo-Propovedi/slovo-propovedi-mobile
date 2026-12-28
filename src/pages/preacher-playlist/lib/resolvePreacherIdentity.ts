import { type Ctx } from '@reatom/framework'
import {
  mapPreacherEntityToPreacherItem,
  type PreacherItem,
  readCachedPreacherIdentity,
  writeCachedPreacherIdentity,
} from 'entities/preacher'
import { preachersApi } from 'shared/api'

const normalizeName = (name: string) => name.trim().toLowerCase()

const storeIdentity = (ctx: Ctx, normalizedName: string, identity: PreacherItem) => {
  void writeCachedPreacherIdentity(ctx, normalizedName, identity)
}

const resolveById = async (ctx: Ctx, preacher: string): Promise<PreacherItem> => {
  const entity = await preachersApi.getPreachers().preacherControllerFindOne(preacher)
  const identity = mapPreacherEntityToPreacherItem(entity)
  storeIdentity(ctx, normalizeName(identity.name), identity)
  return identity
}

const resolveByArtist = async (ctx: Ctx, artist: string): Promise<null | PreacherItem> => {
  const normalizedArtist = normalizeName(artist)
  const cached = await readCachedPreacherIdentity(ctx, normalizedArtist)
  if (cached) return cached

  const response = await preachersApi.getPreachers().preacherControllerFindAll({ search: artist })
  const match = response.preachers.find(
    preacherEntity => normalizeName(preacherEntity.name) === normalizedArtist,
  )
  if (!match) return null

  const identity = mapPreacherEntityToPreacherItem(match)
  storeIdentity(ctx, normalizedArtist, identity)
  return identity
}

/**
 * Resolves the preacher identity behind a page target. A uuid resolves through
 * `GET /preachers/{id}`; a legacy artist hits the artist -> identity cache or
 * resolves through the exact-name match of `GET /preachers?search=`. Every
 * resolved identity is cached under its normalized name so a later artist open
 * skips the search request.
 * @param ctx - Reatom context (reads/writes the identity cache).
 * @param params - Parsed target params.
 * @param params.artist - Legacy artist name fallback.
 * @param params.preacher - Preacher uuid, blank for the artist fallback.
 */
export const resolvePreacherIdentity = async (
  ctx: Ctx,
  { artist, preacher }: { artist: string; preacher: string },
): Promise<null | PreacherItem> => {
  if (preacher) return resolveById(ctx, preacher)
  if (!artist) return null

  return resolveByArtist(ctx, artist)
}
