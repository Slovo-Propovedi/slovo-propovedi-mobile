import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { type PreacherPressTarget } from 'shared/routing'
import { EmptyState } from 'shared/ui'
import { type PagedSearch } from '../lib/pagedGroup'
import { type SearchGroup } from '../lib/searchGroup'
import { type SearchResultsFocus } from '../lib/useSearchListFocus'
import { RecentSearchesSection } from './RecentSearchesSection'
import { SearchResultsList } from './SearchResultsList'
import { type SearchScope } from './searchScopeLabels'
import {
  wrapFirstSearchRow,
  wrapSearchRowFavoriteButton,
  wrapSearchRowMenuButton,
} from './searchTargets'

const READ_PLACEHOLDER = 'Раздел «Читать» скоро появится'

/**
 * The content below the field: the paginated results for a results-length
 * query, the recents on the home pose, and the read placeholder in that scope.
 * @param root0 - Content props.
 * @param root0.group - Selected results group.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist flow.
 * @param root0.onPlaylistPress - Opens a playlist.
 * @param root0.onPreacherPress - Opens a preacher.
 * @param root0.onRemoveFromSearchHistory - Removes a sermon from the recents.
 * @param root0.onSermonPress - Plays a sermon.
 * @param root0.paged - Paginated search state.
 * @param root0.query - The live query.
 * @param root0.resultsFocus - Unified search-list focus adapter for result rows.
 * @param root0.rowGutter - Horizontal row gutter aligned with the field magnifier.
 * @param root0.scope - Selected search scope.
 * @param root0.showResults - Whether the query crossed the results threshold.
 * @returns The page content for the current pose.
 */
export const SearchPageContent = ({
  group,
  onAddToPlaylist,
  onPlaylistPress,
  onPreacherPress,
  onRemoveFromSearchHistory,
  onSermonPress,
  paged,
  query,
  resultsFocus,
  rowGutter,
  scope,
  showResults,
}: {
  group: SearchGroup
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onPlaylistPress: (playlist: PlaylistData) => void
  onPreacherPress: (target: PreacherPressTarget) => void
  onRemoveFromSearchHistory: (sermonId: string) => void
  onSermonPress: (sermon: SermonData) => void
  paged: PagedSearch
  query: string
  resultsFocus?: SearchResultsFocus
  rowGutter?: number
  scope: SearchScope
  showResults: boolean
}) => {
  if (scope === 'read') return <EmptyState message={READ_PLACEHOLDER} />

  if (!showResults)
    return (
      <RecentSearchesSection
        rowGutter={rowGutter}
        onPress={onSermonPress}
        onAddToPlaylist={onAddToPlaylist}
      />
    )

  return (
    <SearchResultsList
      group={group}
      paged={paged}
      query={query}
      rowGutter={rowGutter}
      resultsFocus={resultsFocus}
      onSermonPress={onSermonPress}
      onPlaylistPress={onPlaylistPress}
      onAddToPlaylist={onAddToPlaylist}
      wrapFirstRow={wrapFirstSearchRow}
      onPreacherPress={onPreacherPress}
      wrapMenuButton={wrapSearchRowMenuButton}
      wrapFavoriteButton={wrapSearchRowFavoriteButton}
      onRemoveFromSearchHistory={onRemoveFromSearchHistory}
    />
  )
}
