import { useAtom } from '@reatom/npm-react'
import { StyleSheet } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { ListFocusContainer, ListFocusHintChip } from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'
import { type SearchResultsFocus, useSearchListFocus } from '../lib/useSearchListFocus'
import { SearchGroupList } from './SearchGroupList'
import { type SearchResultsListProps } from './SearchResultsList.types'

// Sermon rows rove row → heart → ⋯; playlist/preacher rows are single stops.
const SERMON_STOPS_PER_ROW = 3
const SINGLE_STOP_PER_ROW = 1
const HINT_TOP_INSET = INDENTS.low

const groupItemCount = ({ group, paged }: Pick<SearchResultsListProps, 'group' | 'paged'>) => {
  if (group === 'sermons') return paged.sermons.items.length
  if (group === 'playlists') return paged.playlists.items.length

  return paged.preachers.items.length
}

const StandaloneSearchResultsList = ({
  itemsPerRow,
  ...props
}: { itemsPerRow: 1 | 3 } & SearchResultsListProps) => {
  const [isPlayerExpanded] = useAtom(isPlayerExpandedAtom)
  const focus = useSearchListFocus({
    resultRowCount: groupItemCount(props),
    resultStopsPerRow: itemsPerRow,
    suggestionCount: 0,
  })

  return (
    <ListFocusContainer
      style={styles.container}
      viewport={focus.listViewport}
      bindings={focus.containerProps}
    >
      <SearchGroupList {...props} focus={focus.resultFocus} />
      {!isPlayerExpanded && (
        <ListFocusHintChip topInset={HINT_TOP_INSET} model={focus.listFocusModel} />
      )}
    </ListFocusContainer>
  )
}

/**
 * Search results list for the selected group. When the page owns the unified
 * search list (suggestions + results), the result rows plug into its focus
 * wiring; standalone usage (tests/preview) wraps its own list-focus container.
 * @param props - Group data, actions, gutter and onboarding wrappers.
 * @param props.resultsFocus - Unified list focus adapter supplied by the page.
 */
export const SearchResultsList = (
  props: { resultsFocus?: SearchResultsFocus } & SearchResultsListProps,
) => {
  const { resultsFocus, ...listProps } = props
  const itemsPerRow = props.group === 'sermons' ? SERMON_STOPS_PER_ROW : SINGLE_STOP_PER_ROW

  if (resultsFocus !== undefined) return <SearchGroupList {...listProps} focus={resultsFocus} />

  return <StandaloneSearchResultsList {...listProps} itemsPerRow={itemsPerRow} />
}

const styles = StyleSheet.create({
  container: { flex: 1 },
})
