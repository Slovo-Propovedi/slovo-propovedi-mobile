import { type SearchResultsFocus } from '../lib/useSearchListFocus'
import { PlaylistResults, PreacherResults } from './SearchGroupLists'
import { type SearchResultsListProps } from './SearchResultsList.types'
import { SermonResults } from './SearchSermonResults'
import { useSearchResultsListProps } from './useSearchResultsListProps'

/**
 * Search results list for the selected group: a flat list whose rows read the
 * unified list focus gates of the surrounding search list container.
 * @param props - Group data, actions, gutter and onboarding wrappers.
 * @param props.focus - Result-row focus wiring of the unified search list.
 */
export const SearchGroupList = ({
  focus,
  ...props
}: {
  focus: SearchResultsFocus
} & SearchResultsListProps) => {
  const listProps = useSearchResultsListProps({
    group: props.group,
    paged: props.paged,
    query: props.query,
    rowGutter: props.rowGutter,
  })

  return props.group === 'playlists' ? (
    <PlaylistResults
      focus={focus}
      listProps={listProps}
      rowGutter={props.rowGutter}
      onPress={props.onPlaylistPress}
      items={props.paged.playlists.items}
    />
  ) : props.group === 'preachers' ? (
    <PreacherResults
      focus={focus}
      listProps={listProps}
      rowGutter={props.rowGutter}
      onPress={props.onPreacherPress}
      items={props.paged.preachers.items}
    />
  ) : (
    <SermonResults
      focus={focus}
      listProps={listProps}
      rowGutter={props.rowGutter}
      onPress={props.onSermonPress}
      items={props.paged.sermons.items}
      wrapFirstRow={props.wrapFirstRow}
      wrapMenuButton={props.wrapMenuButton}
      onAddToPlaylist={props.onAddToPlaylist}
      wrapFavoriteButton={props.wrapFavoriteButton}
      onRemoveFromSearchHistory={props.onRemoveFromSearchHistory}
    />
  )
}
