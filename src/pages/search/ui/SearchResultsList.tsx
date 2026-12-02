import { type ReactElement, useMemo } from 'react'
import Animated from 'react-native-reanimated'
import { SearchPlaylistRow, SearchPreacherRow, SearchResultsRow } from 'features/sermon-search'
import { useHistoryProgressMap, useHistorySermonIds } from 'entities/listening-history'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { type PagedSearch } from '../lib/pagedGroup'
import { type SearchGroup } from '../lib/searchGroup'
import { useSearchResultsListProps } from './useSearchResultsListProps'

export const SearchResultsList = ({
  group,
  onAddToPlaylist,
  onPlaylistPress,
  onPreacherPress,
  onRemoveFromSearchHistory,
  onSermonPress,
  paged,
  query,
  rowGutter,
  wrapFirstRow,
  wrapMenuButton,
}: {
  group: SearchGroup
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onPlaylistPress: (playlist: PlaylistData) => void
  onPreacherPress: (artist: string) => void
  onRemoveFromSearchHistory: (sermonId: string) => void
  onSermonPress: (sermon: SermonData) => void
  paged: PagedSearch
  query: string
  rowGutter?: number
  wrapFirstRow?: (row: ReactElement) => ReactElement
  wrapMenuButton?: (button: ReactElement) => ReactElement
}) => {
  const progressMap = useHistoryProgressMap()
  const historySermonIds = useHistorySermonIds()
  const listProps = useSearchResultsListProps({ group, paged, query, rowGutter })
  // Stable per-sermon removers keep the memoized rows from re-rendering when
  // the parent re-renders for an unrelated reason (e.g. a query keystroke).
  const removeHandlers = useMemo(
    () =>
      new Map(
        paged.sermons.items.map(
          sermon => [sermon.id, () => onRemoveFromSearchHistory(sermon.id)] as const,
        ),
      ),
    [onRemoveFromSearchHistory, paged.sermons.items],
  )

  if (group === 'playlists')
    return (
      <Animated.FlatList
        {...listProps}
        data={paged.playlists.items}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <SearchPlaylistRow playlist={item} rowGutter={rowGutter} onPress={onPlaylistPress} />
        )}
      />
    )

  if (group === 'preachers')
    return (
      <Animated.FlatList
        {...listProps}
        data={paged.preachers.items}
        keyExtractor={artist => artist}
        renderItem={({ item }) => (
          <SearchPreacherRow artist={item} rowGutter={rowGutter} onPress={onPreacherPress} />
        )}
      />
    )

  const renderSermon = ({ index, item }: { index: number; item: SermonData }) => {
    const row = (
      <SearchResultsRow
        sermon={item}
        rowGutter={rowGutter}
        onPress={onSermonPress}
        onAddToPlaylist={onAddToPlaylist}
        progress={progressMap.get(item.id)}
        inHistory={historySermonIds.has(item.id)}
        onRemoveFromSearchHistory={removeHandlers.get(item.id)}
        menuButtonWrapper={index === 0 ? wrapMenuButton : undefined}
      />
    )

    return index === 0 && wrapFirstRow ? wrapFirstRow(row) : row
  }

  return (
    <Animated.FlatList
      {...listProps}
      renderItem={renderSermon}
      data={paged.sermons.items}
      keyExtractor={item => item.id}
    />
  )
}
