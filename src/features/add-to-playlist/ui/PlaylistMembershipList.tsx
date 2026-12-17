import { type ReactElement, useRef } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import { useListFocusRows } from 'shared/lib/list-focus-rows'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { type PlaylistMembership } from '../lib/useSortedPlaylists'
import { PlaylistMembershipRow } from './PlaylistMembershipRow'

const MAX_LIST_HEIGHT = 360
const LIST_PADDING = INDENTS.medium

// The modal's inner scroll area. Bounded height keeps the list scrollable
// instead of letting a long playlist collection grow the dialog off-screen.
export const PlaylistMembershipList = ({
  items,
  onToggle,
  renderRowWrapper,
  values,
}: {
  items: PlaylistMembership[]
  onToggle: (playlistId: string) => void
  /** Оборачивает строку плейлиста (например, в онбординг-цель). */
  renderRowWrapper?: (row: ReactElement, playlistId: string) => ReactElement
  values: Record<string, boolean>
}) => {
  const { currentTheme } = useTheme()
  const listRef = useRef<FlatList<PlaylistMembership>>(null)
  const { containerProps, getRowFocus, handleScrollToIndexFailed } = useListFocusRows({
    elementCount: items.length,
    elementsPerRow: 1,
    enableSheetChain: true,
    listRef,
  })

  return (
    <View {...containerProps}>
      <FlatList
        data={items}
        ref={listRef}
        contentContainerStyle={styles.content}
        keyExtractor={item => item.playlist.id}
        onScrollToIndexFailed={handleScrollToIndexFailed}
        style={[styles.list, { backgroundColor: currentTheme.surface }]}
        renderItem={({ index, item }) => {
          const row = (
            <PlaylistMembershipRow
              title={item.playlist.title}
              isContained={item.isContained}
              listFocus={getRowFocus(index)}
              value={values[item.playlist.id]}
              onChange={() => onToggle(item.playlist.id)}
              sermonCount={item.playlist.sermonIds.length}
            />
          )

          return renderRowWrapper === undefined ? row : renderRowWrapper(row, item.playlist.id)
        }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: LIST_PADDING,
    paddingVertical: INDENTS.low,
  },
  list: {
    maxHeight: MAX_LIST_HEIGHT,
  },
})
