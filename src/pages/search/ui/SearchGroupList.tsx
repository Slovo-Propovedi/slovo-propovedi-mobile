import { useAtom } from '@reatom/npm-react'
import { StyleSheet } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { ListFocusContainer, ListFocusHintChip } from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'
import { type useSearchResultsListFocus } from '../lib/useSearchResultsListFocus'
import { PlaylistResults, PreacherResults } from './SearchGroupLists'
import { type SearchResultsListProps } from './SearchResultsList.types'
import { SermonResults } from './SearchSermonResults'
import { useSearchResultsListProps } from './useSearchResultsListProps'

const HINT_TOP_INSET = INDENTS.low

/**
 * Search results list for the selected group, wrapped in the shared list-focus
 * container: rows rove through their gates, the container anchors the focus
 * ring and hint chip, and the scroll handle follows the rove.
 * @param props - Group data, actions, gutter and onboarding wrappers.
 * @param props.focus - Focus wiring returned by useSearchResultsListFocus.
 */
export const SearchGroupList = ({
  focus,
  ...props
}: {
  focus: ReturnType<typeof useSearchResultsListFocus>
} & SearchResultsListProps) => {
  const listProps = useSearchResultsListProps({
    group: props.group,
    paged: props.paged,
    query: props.query,
    rowGutter: props.rowGutter,
  })
  const [isPlayerExpanded] = useAtom(isPlayerExpandedAtom)

  return (
    <ListFocusContainer
      style={styles.container}
      viewport={focus.listViewport}
      bindings={focus.containerProps}
    >
      {props.group === 'playlists' ? (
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
      )}
      {/* Web keyboard hints live in the page's static in-flow row; this
          overlay chip remains the TV remote hint for the list viewport. */}
      {!isPlayerExpanded && (
        <ListFocusHintChip topInset={HINT_TOP_INSET} model={focus.listFocusModel} />
      )}
    </ListFocusContainer>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
})
