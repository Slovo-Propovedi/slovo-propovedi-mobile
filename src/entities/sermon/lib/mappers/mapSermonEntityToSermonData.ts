import { mapCoverToCoverData, mapPlaylistEntityToPlaylistData } from 'entities/playlist/@x/sermon'
import { type APITypes } from 'shared/api'
import { nullIfEmpty } from 'shared/lib/utils/nullIfEmpty'
import { type SermonData } from '../../model/sermon'

/**
 * Маппер: SermonEntity (API) -> SermonData (App).
 * @param apiSermon - Проповедь из API.
 */
export const mapSermonEntityToSermonData = (apiSermon: APITypes.SermonEntity): SermonData => ({
  artist: apiSermon.artist,
  artwork: nullIfEmpty(apiSermon.artwork),
  artworkBlurhash: nullIfEmpty(apiSermon.artworkBlurhash),
  audioUrl: apiSermon.audioUrl ?? null,
  book: apiSermon.book,
  chapter: apiSermon.chapter,
  cover: mapCoverToCoverData(apiSermon.cover),
  description: apiSermon.description ?? undefined,
  durationSeconds: apiSermon.duration ?? null,
  id: apiSermon.id,
  playlists: apiSermon.playlists?.map(mapPlaylistEntityToPlaylistData),
  preachers: apiSermon.preachers?.map(({ avatar, id, name }) => ({ avatar, id, name })) ?? [],
  textFileUrl: apiSermon.textFileUrl ?? null,
  title: apiSermon.title,
  verse: apiSermon.verse,
  youtubeUrl: apiSermon.youtubeUrl ?? null,
})
