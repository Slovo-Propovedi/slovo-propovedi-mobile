import { useAtom } from '@reatom/npm-react'
import { memo, useCallback, useMemo, useRef } from 'react'
import { type FlatList, type ListRenderItemInfo, type ViewStyle } from 'react-native'
import Animated, {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedScrollHandler,
} from 'react-native-reanimated'
import { useHistoryProgressMap } from 'entities/listening-history'
import { cacheUpdateTriggerAtom } from 'entities/offline-cache'
import { isPlayingAtom, usePlayNewSermon } from 'entities/player'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import {
  buildPlaylistTrackRows,
  type TrackListItemData,
} from '../PlaylistBottomSheet/buildPlaylistTrackRows'
import { useSheetMenuActions } from '../PlaylistBottomSheet/useSheetMenuActions'
import { createPlaylistInlineScrollHandler } from './createPlaylistInlineScrollHandler'
import { PlaylistInlineRow } from './PlaylistInlineRow'
import { createPlaylistInlineRowLayout } from './playlistInlineRowLayout'
import { playlistInlineListContent } from './PlaylistInlineView.styles'
import { usePlaylistInlineScroll } from './usePlaylistInlineScroll'

const INITIAL_NUM_TO_RENDER = 10

const keyExtractor = (item: TrackListItemData) => item.id

/**
 * Borderless queue list of the inline fullscreen view. An `Animated.FlatList` —
 * the gorhom `BottomSheetFlatList` requires the sheet context — reusing the
 * sheet's row and data/menu builders. It is the scroll driver of the list mode:
 * every offset lands in `scrollY` on the UI thread, hiding the compact row. Row
 * press plays the sermon and keeps the list open.
 * @param root0 - List props.
 * @param root0.currentAudioId - Current sermon id for the now-playing row.
 * @param root0.headerBlockHeight - Measured height of the top block, reserved on top.
 * @param root0.insets - Applied lateral safe-area insets of the content gutters.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal from row menus.
 * @param root0.playlist - Queue rendered as rows.
 * @param root0.scrollY - Shared vertical offset driving the compact-row hide.
 */
export const PlaylistInlineList = memo(
  ({
    currentAudioId,
    headerBlockHeight,
    insets,
    onAddToPlaylist,
    playlist,
    scrollY,
    style,
  }: {
    currentAudioId?: string
    headerBlockHeight: number
    insets: { left: number; right: number }
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    playlist: PlaylistData
    scrollY: SharedValue<number>
    style?: AnimatedStyle<ViewStyle>
  }) => {
    const [isAudioPlaying] = useAtom(isPlayingAtom)
    const [cacheTrigger] = useAtom(cacheUpdateTriggerAtom)
    const progressMap = useHistoryProgressMap()
    const playNewSermon = usePlayNewSermon()
    const listRef = useRef<FlatList<TrackListItemData>>(null)
    const rows = useMemo(() => buildPlaylistTrackRows(playlist), [playlist])
    const buildMenuActions = useSheetMenuActions(playlist, progressMap, onAddToPlaylist)
    const {
      handleDragEnd,
      handleDragStart,
      handleMomentumEnd,
      handleMomentumStart,
      handleScrollToIndexFailed,
      scrollToCurrent,
    } = usePlaylistInlineScroll({ currentAudioId, listRef, playlist })

    const handleScroll = useAnimatedScrollHandler(createPlaylistInlineScrollHandler({ scrollY }))

    const handlePress = useCallback(
      (index: number) => {
        const sermon = playlist.sermons[index]
        if (!sermon?.audioUrl) return
        void playNewSermon({ playlist, sermon })
      },
      [playlist, playNewSermon],
    )

    const renderItem = useCallback(
      ({ index, item }: ListRenderItemInfo<TrackListItemData>) => (
        <PlaylistInlineRow
          item={item}
          index={index}
          onPress={handlePress}
          cover={playlist.cover}
          cacheTrigger={cacheTrigger}
          currentAudioId={currentAudioId}
          isAudioPlaying={isAudioPlaying}
          menuActions={buildMenuActions(item.id)}
        />
      ),
      [buildMenuActions, cacheTrigger, currentAudioId, handlePress, isAudioPlaying, playlist.cover],
    )

    const getItemLayout = useMemo(
      () => createPlaylistInlineRowLayout(headerBlockHeight),
      [headerBlockHeight],
    )

    return (
      <Animated.FlatList
        data={rows}
        ref={listRef}
        style={style}
        renderItem={renderItem}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        onLayout={scrollToCurrent}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        onScrollEndDrag={handleDragEnd}
        onScrollBeginDrag={handleDragStart}
        onMomentumScrollEnd={handleMomentumEnd}
        initialNumToRender={INITIAL_NUM_TO_RENDER}
        onMomentumScrollBegin={handleMomentumStart}
        onScrollToIndexFailed={handleScrollToIndexFailed}
        contentContainerStyle={playlistInlineListContent(insets, headerBlockHeight)}
      />
    )
  },
)
