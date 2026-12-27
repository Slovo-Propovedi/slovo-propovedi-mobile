import { getEntrySermon, type ListeningHistoryEntry } from 'entities/listening-history'
import { type PlaylistData } from 'entities/playlist'
import { formatRelativeDate } from 'shared/lib/format'
import { resolveArtworkBlurhash } from '../../lib/resolveArtworkBlurhash'
import { type TrackListItemData } from '../PlaylistBottomSheet/buildPlaylistTrackRows'

export interface HistoryPageRow {
  cover: PlaylistData['cover']
  item: TrackListItemData
}

/**
 * Maps a stored history entry to the queue-row shape so the history page
 * reuses `PlaylistInlineRow` and its menu/cache/progress wiring. The subtitle
 * is the relative listen date, matching the history page wording.
 * @param entry - Stored listening history entry.
 */
export const buildHistoryPageRow = (entry: ListeningHistoryEntry): HistoryPageRow | null => {
  const sermon = getEntrySermon(entry)
  if (!sermon) return null

  return {
    // The aspect comes from the same source that supplied the artwork: the
    // sermon's own cover when the sermon has artwork, otherwise the playlist.
    cover: sermon.artwork != null ? sermon.cover : entry.playlist.cover,
    item: {
      artwork: sermon.artwork ?? entry.playlist.artwork ?? undefined,
      blurhash: resolveArtworkBlurhash(sermon, entry.playlist) ?? null,
      id: sermon.id,
      sermon,
      subtitle: formatRelativeDate(entry.lastPlayedAt),
      title: sermon.title,
      url: sermon.audioUrl,
    },
  }
}
