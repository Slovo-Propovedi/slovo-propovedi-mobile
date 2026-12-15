import { useIsFocused } from 'expo-router'
import { forwardRef, useRef } from 'react'
import { type FlatList, StyleSheet, Text } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated from 'react-native-reanimated'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { useListFocusRows, useListScrollEnabled } from 'shared/lib/list-focus-rows'
import { useDpadListFocusBack, useExitListOnBlur } from 'shared/lib/list-navigation'
import { ListFocusContainer, ListFocusHintChip } from 'shared/ui'
import { useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'
import { PLAYLIST_LIST_TUNING, PLAYLIST_MAINTAIN_VISIBLE_POSITION } from './playlistListTuning'
import { PlaylistPullBlock } from './PlaylistPullBlock'
import { PlaylistPullFooterReserve } from './PlaylistPullFooterReserve'
import { PlaylistRowFocusContext } from './playlistRowFocusContext'
import { type PlaylistTrackListProps } from './PlaylistTrackList.types'
import { type TracksListData } from './usePlaylistNavigationOptions'
import { usePlaylistTrackListDecoration } from './usePlaylistTrackListDecoration'

const DEFAULT_EMPTY_MESSAGE = 'Этот плейлист пустой'
// A row owns two roving stops: the row itself and its ⋯ menu button.
const ROVING_STOPS_PER_ROW = 2

export const PlaylistTrackList = forwardRef<
  FlatList<TracksListData[number]>,
  PlaylistTrackListProps
>(
  (
    {
      contentPull,
      data,
      emptyMessage = DEFAULT_EMPTY_MESSAGE,
      emptyMessageColor,
      headerElement,
      onContainerFocus,
      onScroll,
      pullGesture,
      renderItem,
      reserveHeight,
      separatorColor,
      separatorRightInset,
      style,
    },
    ref,
  ) => {
    const { bottomChromeHeight, topChromeHeight } = useScreenChromePadding()
    const { renderPulledItem, Separator } = usePlaylistTrackListDecoration({
      contentPull,
      renderItem,
      reserveHeight,
      separatorColor,
      separatorRightInset,
    })

    // The list keeps its own handle for the focus scroll while still exposing
    // the list to the owner (scroll-to-list).
    const listRef = useRef<FlatList<TracksListData[number]> | null>(null)
    const setListRef = useMergedRef(listRef, ref)
    const { containerProps, getRowFocus, handleScrollToIndexFailed, isFocusGated, listFocusModel } =
      useListFocusRows({
        elementCount: data.length * ROVING_STOPS_PER_ROW,
        elementsPerRow: ROVING_STOPS_PER_ROW,
        enableDpadGate: true,
        enableHeaderFocusEscape: true,
        listRef,
        onContainerFocus,
      })
    const isFocused = useIsFocused()
    useDpadListFocusBack(listFocusModel)
    useExitListOnBlur(listFocusModel, isFocused)
    const listScrollEnabled = useListScrollEnabled(listFocusModel)
    // Native platforms keep their pre-gate defaults where the gate is off: no
    // gate object, no context churn.
    const rowFocusGate = isFocusGated ? getRowFocus : undefined

    return (
      <PlaylistRowFocusContext.Provider value={rowFocusGate}>
        <GestureDetector gesture={pullGesture}>
          <ListFocusContainer style={styles.content} bindings={containerProps}>
            <Animated.FlatList
              data={data}
              style={style}
              ref={setListRef}
              onScroll={onScroll}
              scrollEventThrottle={16}
              scrollEnabled={listScrollEnabled}
              onScrollToIndexFailed={handleScrollToIndexFailed}
              maintainVisibleContentPosition={PLAYLIST_MAINTAIN_VISIBLE_POSITION}
              {...PLAYLIST_LIST_TUNING}
              testID='playlist-track-list'
              renderItem={renderPulledItem}
              ItemSeparatorComponent={Separator}
              ListHeaderComponent={headerElement}
              keyExtractor={(item, index) => item.id || `playlist-track-${index}`}
              ListFooterComponent={
                <PlaylistPullFooterReserve
                  contentPull={contentPull}
                  reserveHeight={reserveHeight}
                />
              }
              ListEmptyComponent={
                <PlaylistPullBlock contentPull={contentPull} reserveHeight={reserveHeight}>
                  <Text style={{ color: emptyMessageColor, marginHorizontal: 'auto' }}>
                    {emptyMessage}
                  </Text>
                </PlaylistPullBlock>
              }
              contentContainerStyle={{
                paddingBottom: bottomChromeHeight + INDENTS.low,
                // The header is transparent, so the wide layout's floating top island
                // would cover the top of the artwork header; compact reserves nothing.
                paddingTop: topChromeHeight,
              }}
            />
            <ListFocusHintChip model={listFocusModel} topInset={topChromeHeight + INDENTS.low} />
          </ListFocusContainer>
        </GestureDetector>
      </PlaylistRowFocusContext.Provider>
    )
  },
)
PlaylistTrackList.displayName = 'PlaylistTrackList'

const styles = StyleSheet.create({
  content: { flex: 1 },
})
