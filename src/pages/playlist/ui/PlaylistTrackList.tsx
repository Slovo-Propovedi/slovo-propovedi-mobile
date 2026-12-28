import { forwardRef, useRef } from 'react'
import { type FlatList, Text } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated from 'react-native-reanimated'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { ListFocusContainer, webScrollHostProps } from 'shared/ui'
import { useScreenChromePadding } from 'shared/ui/layout'
import { PLAYLIST_LIST_TUNING, PLAYLIST_MAINTAIN_VISIBLE_POSITION } from './playlistListTuning'
import { PlaylistPullBlock } from './PlaylistPullBlock'
import { PlaylistRowFocusContext } from './playlistRowFocusContext'
import { getContentContainerStyle, styles } from './PlaylistTrackList.styles'
import { type PlaylistTrackListProps } from './PlaylistTrackList.types'
import { PlaylistTrackListFooter } from './PlaylistTrackListFooter'
import { TrackListHintChip } from './TrackListHintChip'
import { type TracksListData } from './usePlaylistNavigationOptions'
import { usePlaylistTrackListDecoration } from './usePlaylistTrackListDecoration'
import { usePlaylistTrackListFocus } from './usePlaylistTrackListFocus'

type TrackList = FlatList<TracksListData[number]>

export const PlaylistTrackList = forwardRef<TrackList, PlaylistTrackListProps>(
  (
    {
      contentPull,
      data,
      emptyMessage = 'Этот плейлист пустой',
      emptyMessageColor,
      headerBlockHeight,
      headerElement,
      isSummaryFooterHidden,
      onContainerFocus,
      onEndReached,
      onPressPreacher,
      onPressPreachersTitle,
      onScroll,
      pullGesture,
      renderItem,
      reserveHeight,
      separatorColor,
      separatorRightInset,
      sermons,
      style,
      textColor,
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

    // Local handle for the focus scroll while still exposing the list to the owner.
    const listRef = useRef<null | TrackList>(null)
    const setListRef = useMergedRef(listRef, ref)
    const {
      containerProps,
      getRowFocus,
      handleListLayout,
      handleScrollToIndexFailed,
      isFocusGated,
      isPlayerExpanded,
      listFocusModel,
      listScrollEnabled,
      listViewport,
    } = usePlaylistTrackListFocus({
      dataLength: data.length,
      headerBlockHeight,
      listRef,
      onContainerFocus,
    })
    // Native platforms keep pre-gate defaults where the gate is off.
    return (
      <PlaylistRowFocusContext.Provider value={isFocusGated ? getRowFocus : undefined}>
        <GestureDetector gesture={pullGesture}>
          <ListFocusContainer
            style={styles.content}
            viewport={listViewport}
            bindings={containerProps}
            ariaHidden={isPlayerExpanded}
          >
            <Animated.FlatList
              {...webScrollHostProps(style)}
              data={data}
              ref={setListRef}
              onScroll={onScroll}
              scrollEventThrottle={16}
              onEndReached={onEndReached}
              onLayout={handleListLayout}
              scrollEnabled={listScrollEnabled}
              onScrollToIndexFailed={handleScrollToIndexFailed}
              maintainVisibleContentPosition={PLAYLIST_MAINTAIN_VISIBLE_POSITION}
              {...PLAYLIST_LIST_TUNING}
              testID='playlist-track-list'
              renderItem={renderPulledItem}
              ItemSeparatorComponent={Separator}
              ListHeaderComponent={headerElement}
              keyExtractor={(item, index) => item.id || `playlist-track-${index}`}
              contentContainerStyle={getContentContainerStyle(topChromeHeight, bottomChromeHeight)}
              ListEmptyComponent={
                <PlaylistPullBlock contentPull={contentPull} reserveHeight={reserveHeight}>
                  <Text style={{ color: emptyMessageColor, marginHorizontal: 'auto' }}>
                    {emptyMessage}
                  </Text>
                </PlaylistPullBlock>
              }
              ListFooterComponent={
                <PlaylistTrackListFooter
                  sermons={sermons}
                  textColor={textColor}
                  contentPull={contentPull}
                  reserveHeight={reserveHeight}
                  separatorColor={separatorColor}
                  onPressPreacher={onPressPreacher}
                  isSummaryFooterHidden={isSummaryFooterHidden}
                  onPressPreachersTitle={onPressPreachersTitle}
                />
              }
            />
            <TrackListHintChip model={listFocusModel} />
          </ListFocusContainer>
        </GestureDetector>
      </PlaylistRowFocusContext.Provider>
    )
  },
)
PlaylistTrackList.displayName = 'PlaylistTrackList'
