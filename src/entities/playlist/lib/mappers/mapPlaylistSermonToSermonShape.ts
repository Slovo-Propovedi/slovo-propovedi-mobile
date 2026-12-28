import { type APITypes } from 'shared/api'
import { nullIfEmpty } from 'shared/lib/utils/nullIfEmpty'
import { type SermonShape } from 'shared/model'
import { mapCoverToCoverData } from './mapCoverToCoverData'
import { mapPlaylistSermonPlaylistsItemToPlaylistData } from './mapPlaylistSermonPlaylistsItemToPlaylistData'

/**
 * Маппер: PlaylistSermon (API) -> SermonShape (структурная граница домена).
 * Проповедь внутри плейлиста: playlists содержит только лёгкие ссылки на плейлисты.
 * Канонический доменный `SermonData` живёт в entities/sermon; здесь — структурная
 * форма, чтобы playlist/section не тянули сущность проповеди.
 * @param apiSermon - Проповедь из плейлиста в API.
 */
export const mapPlaylistSermonToSermonShape = (
  apiSermon: APITypes.PlaylistSermon,
): SermonShape => ({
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
  playlists: apiSermon.playlists?.map(mapPlaylistSermonPlaylistsItemToPlaylistData),
  preachers: apiSermon.preachers?.map(({ avatar, id, name }) => ({ avatar, id, name })) ?? [],
  textFileUrl: apiSermon.textFileUrl ?? null,
  title: apiSermon.title,
  verse: apiSermon.verse,
  youtubeUrl: apiSermon.youtubeUrl ?? null,
})
