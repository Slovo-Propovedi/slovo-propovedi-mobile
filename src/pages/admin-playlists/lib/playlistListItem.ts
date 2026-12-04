import z from 'zod'
import { type APITypes } from 'shared/api'
import { playlistsSchemas } from 'shared/api/generated'

const playlistEntitySchema =
  playlistsSchemas.PlaylistControllerFindAll200Response.shape.playlists.element

export const playlistListItemSchema = playlistEntitySchema
  .pick({
    artwork: true,
    createdAt: true,
    id: true,
    title: true,
  })
  .extend({
    // Optional so page caches written before cover BlurHashes/dimensions stay readable.
    blurhash: z.string().nullable().optional(),
    imageHeight: z.number().nullable().optional(),
    imageWidth: z.number().nullable().optional(),
    sectionsCount: z.number().int().nonnegative(),
    sermonsCount: z.number().int().nonnegative(),
  })

export type AdminPlaylistsListItem = z.infer<typeof playlistListItemSchema>

export const toPlaylistListItem = (playlist: APITypes.PlaylistEntity): AdminPlaylistsListItem => ({
  artwork: playlist.artwork,
  blurhash: playlist.cover?.blurhash ?? null,
  createdAt: playlist.createdAt,
  id: playlist.id,
  imageHeight: playlist.cover?.imageHeight ?? null,
  imageWidth: playlist.cover?.imageWidth ?? null,
  sectionsCount: playlist.sections.length,
  sermonsCount: playlist.sermons.length,
  title: playlist.title,
})
