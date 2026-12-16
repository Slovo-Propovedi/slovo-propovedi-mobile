import { memo } from 'react'
import { type PlaylistData } from 'entities/playlist'
import { TRACK_LIST_ITEM_SIZES } from 'entities/track-list'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { PlaylistLetterAvatar } from 'shared/ui'
import { SearchListItem } from './SearchListItem'

export const SearchPlaylistRow = memo(
  ({
    listFocus,
    onPress,
    playlist,
    rowGutter,
  }: {
    listFocus?: ListFocusGate
    onPress: (playlist: PlaylistData) => void
    playlist: PlaylistData
    rowGutter?: number
  }) => (
    <SearchListItem
      rowGutter={rowGutter}
      listFocus={listFocus}
      title={playlist.title}
      artwork={playlist.artwork}
      subtitle={playlist.description}
      onPress={() => onPress(playlist)}
      blurhash={playlist.cover?.blurhash}
      imageWidth={playlist.cover?.imageWidth}
      imageHeight={playlist.cover?.imageHeight}
      artworkNode={
        playlist.artwork == null ? (
          <PlaylistLetterAvatar title={playlist.title} size={TRACK_LIST_ITEM_SIZES.albumArtSize} />
        ) : undefined
      }
    />
  ),
)
