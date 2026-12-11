import { type TrackListItemData } from '../PlaylistBottomSheet/buildPlaylistTrackRows'
import { PLAYLIST_INLINE_ROW_STRIDE } from './PlaylistInlineView.styles'

/**
 * FlatList row geometry of the inline queue. The list frame starts at the
 * playlist header, so rows are content-relative: offsets are the plain row
 * stride with no reserved top block.
 */
export const createPlaylistInlineRowLayout =
  () => (_data: ArrayLike<TrackListItemData> | null | undefined, index: number) => ({
    index,
    length: PLAYLIST_INLINE_ROW_STRIDE,
    offset: PLAYLIST_INLINE_ROW_STRIDE * index,
  })
