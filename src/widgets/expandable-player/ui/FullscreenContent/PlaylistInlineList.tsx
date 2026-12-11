import { useAtom } from '@reatom/npm-react'
import { memo, useCallback, useMemo, useRef } from 'react'
import { FlatList, type ListRenderItemInfo } from 'react-native'
import { useHistoryProgressMap } from 'entities/listening-history'
import { cacheUpdateTriggerAtom } from 'entities/offline-cache'
import { isPlayingAtom, usePlayNewSermon } from 'entities/player'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import {
  buildPlaylistTrackRows,
  type TrackListItemData,
} from '../PlaylistBottomSheet/buildPlaylistTrackRows'
import { PlaylistSheetRow } from '../PlaylistBottomSheet/PlaylistSheetRow'
import { useSheetMenuActions } from '../PlaylistBottomSheet/useSheetMenuActions'
import { PLAYLIST_INLINE_ROW_STRIDE, playlistInlineStyles } from './PlaylistInlineView.styles'
import { usePlaylistInlineScroll } from './usePlaylistInlineScroll'

const INITIAL_NUM_TO_RENDER = 10
// The fullscreen player paints on the artwork-derived dark backdrop; the row's
// palette variant takes its text from this explicit color, never the app theme.
const PLAYER_TEXT_COLOR = '#fff'

const keyExtractor = (item: TrackListItemData) => item.id

/**
 * Borderless queue list of the inline fullscreen view. A plain FlatList — the
 * gorhom `BottomSheetFlatList` requires the sheet context — reusing the sheet's
 * row and data/menu builders. Row press plays the sermon and keeps the list open.
 * @param root0 - List props.
 * @param root0.currentAudioId - Current sermon id for the now-playing row.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal from row menus.
 * @param root0.playlist - Queue rendered as rows.
 */
export const PlaylistInlineList = memo(
  ({
    currentAudioId,
    onAddToPlaylist,
    playlist,
  }: {
    currentAudioId?: string
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    playlist: PlaylistData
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
        <PlaylistSheetRow
          id={item.id}
          index={index}
          title={item.title}
          variant='playlist'
          audioUrl={item.url}
          sermon={item.sermon}
          onPress={handlePress}
          artwork={item.artwork}
          blurhash={item.blurhash}
          subtitle={item.subtitle}
          cacheTrigger={cacheTrigger}
          textColor={PLAYER_TEXT_COLOR}
          isPlaying={currentAudioId === item.id}
          imageWidth={playlist.cover?.imageWidth}
          menuActions={buildMenuActions(item.id)}
          imageHeight={playlist.cover?.imageHeight}
          isAudioPlaying={currentAudioId === item.id && isAudioPlaying}
        />
      ),
      [buildMenuActions, cacheTrigger, currentAudioId, handlePress, isAudioPlaying, playlist.cover],
    )

    const getItemLayout = useCallback(
      (_data: ArrayLike<TrackListItemData> | null | undefined, index: number) => ({
        index,
        length: PLAYLIST_INLINE_ROW_STRIDE,
        offset: PLAYLIST_INLINE_ROW_STRIDE * index,
      }),
      [],
    )

    return (
      <FlatList
        data={rows}
        ref={listRef}
        renderItem={renderItem}
        onLayout={scrollToCurrent}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        onScrollEndDrag={handleDragEnd}
        onScrollBeginDrag={handleDragStart}
        onMomentumScrollEnd={handleMomentumEnd}
        initialNumToRender={INITIAL_NUM_TO_RENDER}
        onMomentumScrollBegin={handleMomentumStart}
        onScrollToIndexFailed={handleScrollToIndexFailed}
        contentContainerStyle={playlistInlineStyles.listContent}
      />
    )
  },
)
