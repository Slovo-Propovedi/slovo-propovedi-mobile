import { type ReactElement, useMemo } from 'react'
import Animated from 'react-native-reanimated'
import { SearchResultsRow } from 'features/sermon-search'
import { useHistoryProgressMap, useHistorySermonIds } from 'entities/listening-history'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { webScrollHostProps } from 'shared/ui'
import { type useSearchResultsListFocus } from '../lib/useSearchResultsListFocus'
import { type useSearchResultsListProps } from './useSearchResultsListProps'

type Focus = ReturnType<typeof useSearchResultsListFocus>
type ListProps = ReturnType<typeof useSearchResultsListProps>

export const SermonResults = ({
  focus,
  items,
  listProps,
  onAddToPlaylist,
  onPress,
  onRemoveFromSearchHistory,
  rowGutter,
  wrapFavoriteButton,
  wrapFirstRow,
  wrapMenuButton,
}: {
  focus: Focus
  items: SermonData[]
  listProps: ListProps
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onPress: (sermon: SermonData) => void
  onRemoveFromSearchHistory: (sermonId: string) => void
  rowGutter?: number
  wrapFavoriteButton?: (button: ReactElement) => ReactElement
  wrapFirstRow?: (row: ReactElement) => ReactElement
  wrapMenuButton?: (button: ReactElement) => ReactElement
}) => {
  const progressMap = useHistoryProgressMap()
  const historySermonIds = useHistorySermonIds()
  // Stable per-sermon removers keep the memoized rows from re-rendering on
  // unrelated parent renders (e.g. a query keystroke).
  const removeHandlers = useMemo(
    () =>
      new Map(
        items.map(sermon => [sermon.id, () => onRemoveFromSearchHistory(sermon.id)] as const),
      ),
    [items, onRemoveFromSearchHistory],
  )
  const renderSermon = ({ index, item }: { index: number; item: SermonData }) => {
    const row = (
      <SearchResultsRow
        sermon={item}
        onPress={onPress}
        rowGutter={rowGutter}
        onAddToPlaylist={onAddToPlaylist}
        progress={progressMap.get(item.id)}
        listFocus={focus.getRowFocus(index)}
        inHistory={historySermonIds.has(item.id)}
        onRemoveFromSearchHistory={removeHandlers.get(item.id)}
        menuButtonWrapper={index === 0 ? wrapMenuButton : undefined}
        favoriteButtonWrapper={index === 0 ? wrapFavoriteButton : undefined}
      />
    )

    return index === 0 && wrapFirstRow ? wrapFirstRow(row) : row
  }

  return (
    <Animated.FlatList
      {...webScrollHostProps()}
      {...listProps}
      {...{
        onLayout: focus.handleListLayout,
        onScrollToIndexFailed: focus.handleScrollToIndexFailed,
        ref: focus.setListRef,
        scrollEnabled: focus.listScrollEnabled,
      }}
      data={items}
      renderItem={renderSermon}
      keyExtractor={item => item.id}
    />
  )
}
