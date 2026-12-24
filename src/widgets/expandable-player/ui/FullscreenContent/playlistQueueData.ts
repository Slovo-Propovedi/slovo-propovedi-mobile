import { type PlaylistData } from 'entities/playlist'
import {
  buildPlaylistTrackRows,
  type TrackListItemData,
} from '../PlaylistBottomSheet/buildPlaylistTrackRows'

export type QueueItem = QueueHeaderItem | QueueTrackItem

interface QueueHeaderItem {
  kind: 'header'
}

interface QueueTrackItem {
  kind: 'track'
  track: TrackListItemData
}

// Leading non-track cells before the first continuation row: the sticky
// continuation header is item 0, so a row's data index is its continuation
// index plus this.
export const QUEUE_HEADER_ITEMS = 1

const HEADER_ITEM: QueueHeaderItem = { kind: 'header' }

/**
 * List data of the inline continuation queue: the continuation header is item
 * 0 (the sticky header), followed by the sermons AFTER the currently playing
 * one in playlist order. The current sermon and the playlist start are not in
 * the list. A current id absent from the playlist falls back to the full
 * playlist rows; the last sermon leaves a header-only list. The compact cover
 * lives in the list's header component, so all cells ride the one native
 * scroll offset.
 * @param playlist - Queue rendered as rows.
 * @param currentAudioId - Id of the playing sermon; rows start after it.
 */
export const buildQueueItems = (playlist: PlaylistData, currentAudioId?: string): QueueItem[] => {
  const currentIndex = playlist.sermons.findIndex(sermon => sermon.id === currentAudioId)
  const continuationStart = currentIndex < 0 ? 0 : currentIndex + 1
  const continuation: PlaylistData = {
    ...playlist,
    sermons: playlist.sermons.slice(continuationStart),
  }

  return [
    HEADER_ITEM,
    ...buildPlaylistTrackRows(continuation).map<QueueTrackItem>(track => ({
      kind: 'track',
      track,
    })),
  ]
}

/**
 * Key of one queue item; the header has its own fixed key so track ids stay
 * untouched.
 * @param item - Queue item.
 */
export const queueItemKey = (item: QueueItem): string =>
  item.kind === 'header' ? 'queue-header' : item.track.id
