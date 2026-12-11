import { type PlaylistData } from 'entities/playlist'
import { formatSermonReference } from 'entities/sermon'
import { type SermonShape } from 'shared/model'

export interface TrackListItemData {
  artwork?: null | string
  blurhash?: null | string
  id: string
  sermon: SermonShape
  subtitle?: string
  title: string
  url?: string
}

/**
 * Maps a playlist to the row data shared by the queue sheet and the inline
 * fullscreen list. Pure data: no sheet/gorhom coupling, so both hosts reuse it.
 * @param playlist - The queue playlist whose sermons back the rows.
 */
export const buildPlaylistTrackRows = (playlist: PlaylistData): TrackListItemData[] =>
  playlist.sermons.map(sermon => ({
    artwork: playlist.artwork,
    blurhash: playlist.cover?.blurhash ?? null,
    id: sermon.id,
    sermon,
    subtitle: formatSermonReference({
      book: sermon.book,
      chapter: sermon.chapter,
      verse: sermon.verse,
    }),
    title: sermon.title,
    url: sermon.audioUrl ?? undefined,
  }))
