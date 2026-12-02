import { useMemo } from 'react'
import { ActivityIndicator, StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { SearchRowSeparator } from 'features/sermon-search'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import { useBarCollapseOnScroll, useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { type PagedSearch } from '../lib/pagedGroup'
import { type SearchGroup } from '../lib/searchGroup'
import { MIN_RESULTS_VIEW_LENGTH } from '../lib/searchThresholds'
import { SearchResultsListEmpty } from './SearchResultsListEmpty'

const FOOTER_STYLE = { paddingVertical: INDENTS.medium }

/**
 * Builds the shared FlatList props for every search group.
 * @param root0 - List dependencies.
 * @param root0.group - Selected results group.
 * @param root0.paged - Paginated search state.
 * @param root0.query - The live query.
 * @param root0.rowGutter - Horizontal row gutter aligned with the field magnifier.
 * @returns The props shared by the three group lists.
 */
export const useSearchResultsListProps = ({
  group,
  paged,
  query,
  rowGutter,
}: {
  group: SearchGroup
  paged: PagedSearch
  query: string
  rowGutter?: number
}) => {
  const { currentTheme } = useTheme()
  const { bottomChromeSpaceStyle } = useScreenChromePadding()
  const isBarCollapseSuspended = useIsBarCollapseSuspended()
  const barCollapseHandlers = useBarCollapseOnScroll({ isSuspended: isBarCollapseSuspended })
  const showEmptyState = query.trim().length >= MIN_RESULTS_VIEW_LENGTH
  const groupState =
    group === 'sermons' ? paged.sermons : group === 'playlists' ? paged.playlists : paged.preachers
  const RowSeparator = useMemo(
    () => () => <SearchRowSeparator rowGutter={rowGutter} />,
    [rowGutter],
  )

  return {
    ...barCollapseHandlers,
    contentContainerStyle: [
      { borderTopColor: currentTheme.surface, borderTopWidth: StyleSheet.hairlineWidth },
      { flexGrow: 1 },
    ],
    ItemSeparatorComponent: RowSeparator,
    // Poses are focus-invariant, so a drag hides the keyboard and keeps scrolling.
    keyboardDismissMode: 'on-drag' as const,
    keyboardShouldPersistTaps: 'handled' as const,
    ListEmptyComponent: (
      <SearchResultsListEmpty
        rowGutter={rowGutter}
        showEmptyState={showEmptyState}
        isLoading={groupState.isLoading}
      />
    ),
    // An animated `paddingBottom` inside `contentContainerStyle` is not
    // supported by Reanimated, so the bottom reserve is a gliding spacer.
    ListFooterComponent: (
      <>
        {groupState.isLoadingMore && <ActivityIndicator style={FOOTER_STYLE} />}
        <Animated.View style={bottomChromeSpaceStyle} />
      </>
    ),
    onEndReached: () => {
      if (groupState.hasMore && !groupState.isLoadingMore) groupState.loadMore()
    },
    onEndReachedThreshold: 0.4,
    scrollEventThrottle: 16,
  }
}
