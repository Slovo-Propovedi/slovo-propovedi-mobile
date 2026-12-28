import { mapSectionEntityToSectionData } from 'entities/section/@x/playlist'
import { type APITypes } from 'shared/api'
import { nullIfEmpty } from 'shared/lib/utils/nullIfEmpty'
import { type PlaylistData } from '../playlistDataSchema'
import { mapCoverToCoverData } from './mapCoverToCoverData'
import { mapPlaylistSermonToSermonShape } from './mapPlaylistSermonToSermonShape'

/**
 * Маппер: PlaylistEntity (API) -> PlaylistData (App).
 *
 * Конвертирует `sermons` из API в локальный формат.
 * @param apiPlaylist - Плейлист из API.
 */
export const mapPlaylistEntityToPlaylistData = (
  apiPlaylist: APITypes.PlaylistEntity,
): PlaylistData => ({
  artwork: nullIfEmpty(apiPlaylist.artwork),
  artworkBlurhash: nullIfEmpty(apiPlaylist.artworkBlurhash),
  cover: mapCoverToCoverData(apiPlaylist.cover),
  description: apiPlaylist.description ?? undefined,
  durationSeconds: apiPlaylist.durationSeconds ?? null,
  id: apiPlaylist.id,
  preachers: apiPlaylist.preachers?.map(({ avatar, id, name }) => ({ avatar, id, name })) ?? [],
  sections: apiPlaylist.sections.map(mapSectionEntityToSectionData),
  sermons: apiPlaylist.sermons.map(mapPlaylistSermonToSermonShape),
  title: apiPlaylist.title,
})
