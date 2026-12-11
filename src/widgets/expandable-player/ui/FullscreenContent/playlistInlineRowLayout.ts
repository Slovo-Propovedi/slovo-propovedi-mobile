import { type TrackListItemData } from '../PlaylistBottomSheet/buildPlaylistTrackRows'
import { PLAYLIST_INLINE_ROW_STRIDE } from './PlaylistInlineView.styles'

/**
 * FlatList row geometry of the inline queue. The content top padding shifts
 * every row down, so scroll targets include it — otherwise the auto-scroll
 * stops short under the hidden top block.
 * @param headerBlockHeight - Measured height of the top block reserved on top.
 */
export const createPlaylistInlineRowLayout =
  (headerBlockHeight: number) =>
  (_data: ArrayLike<TrackListItemData> | null | undefined, index: number) => ({
    index,
    length: PLAYLIST_INLINE_ROW_STRIDE,
    offset: headerBlockHeight + PLAYLIST_INLINE_ROW_STRIDE * index,
  })
