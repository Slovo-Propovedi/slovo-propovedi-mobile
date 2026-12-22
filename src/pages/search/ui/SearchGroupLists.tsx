import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { SearchPlaylistRow, SearchPreacherRow } from 'features/sermon-search'
import { type PlaylistData } from 'entities/playlist'
import { webScrollHostProps } from 'shared/ui'
import { type SearchResultsFocus } from '../lib/useSearchListFocus'
import { type useSearchResultsListProps } from './useSearchResultsListProps'

type Focus = SearchResultsFocus
type ListProps = ReturnType<typeof useSearchResultsListProps>

const focusProps = (focus: Focus) => ({
  onLayout: focus.handleListLayout,
  onScrollToIndexFailed: focus.handleScrollToIndexFailed,
  ref: focus.setListRef,
  scrollEnabled: focus.listScrollEnabled,
})

export const PlaylistResults = ({
  focus,
  items,
  listProps,
  onPress,
  rowGutter,
}: {
  focus: Focus
  items: PlaylistData[]
  listProps: ListProps
  onPress: (playlist: PlaylistData) => void
  rowGutter?: number
}) => (
  <Animated.FlatList
    {...webScrollHostProps(styles.list)}
    {...listProps}
    {...focusProps(focus)}
    data={items}
    keyExtractor={item => item.id}
    renderItem={({ index, item }) => (
      <SearchPlaylistRow
        playlist={item}
        onPress={onPress}
        rowGutter={rowGutter}
        listFocus={focus.getRowFocus(index)}
      />
    )}
  />
)

export const PreacherResults = ({
  focus,
  items,
  listProps,
  onPress,
  rowGutter,
}: {
  focus: Focus
  items: string[]
  listProps: ListProps
  onPress: (artist: string) => void
  rowGutter?: number
}) => (
  <Animated.FlatList
    {...webScrollHostProps(styles.list)}
    {...listProps}
    {...focusProps(focus)}
    data={items}
    keyExtractor={artist => artist}
    renderItem={({ index, item }) => (
      <SearchPreacherRow
        artist={item}
        onPress={onPress}
        rowGutter={rowGutter}
        listFocus={focus.getRowFocus(index)}
      />
    )}
  />
)

const styles = StyleSheet.create({ list: { flex: 1 } })
