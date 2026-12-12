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

// Leading non-track cells before the first sermon row: the sticky playlist
// header is item 0, so a sermon's data index is its playlist index plus this.
export const QUEUE_HEADER_ITEMS = 1

const HEADER_ITEM: QueueHeaderItem = { kind: 'header' }

/**
 * List data of the inline queue: the playlist header is item 0 (the sticky
 * header), tracks follow in playlist order. The compact cover lives in the
 * list's header component, so all three ride the one native scroll offset.
 * @param playlist - Queue rendered as rows.
 */
export const buildQueueItems = (playlist: PlaylistData): QueueItem[] => [
  HEADER_ITEM,
  ...buildPlaylistTrackRows(playlist).map<QueueTrackItem>(track => ({ kind: 'track', track })),
]

/**
 * Key of one queue item; the header has its own fixed key so track ids stay
 * untouched.
 * @param item - Queue item.
 */
export const queueItemKey = (item: QueueItem): string =>
  item.kind === 'header' ? 'queue-header' : item.track.id
