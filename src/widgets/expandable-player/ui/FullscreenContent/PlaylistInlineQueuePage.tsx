import { type LayoutChangeEvent, View, type ViewInstance, type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { markListFocusExcluded } from 'shared/lib/list-navigation'
import { CompactPlaylistCoverRow } from './CompactPlaylistCoverRow'
import { PlaylistInlineList } from './PlaylistInlineList'
import { PlaylistInlineStickyBand } from './PlaylistInlineStickyBand'

/**
 * Queue page of the fullscreen pager: the inline continuation list with its
 * compact-cover header cell and pinned «Продолжение» band.
 * @param root0 - Queue page props.
 * @param root0.audio - Current sermon backing the compact cover row.
 * @param root0.blurhash - Resolved artwork BlurHash.
 * @param root0.enterStyle - Queue morph enter pose.
 * @param root0.handleBandLayout - Measures the sticky band height.
 * @param root0.handleCoverLayout - Measures the compact cover block height.
 * @param root0.headerBlockHeight - Summed header height for the TV viewport trim.
 * @param root0.insets - Safe-area insets of the player surface.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.insets.top - Top safe-area inset.
 * @param root0.isCascadeOpen - Whether rows fade in one by one on this cold open.
 * @param root0.isMorphing - Whether the cover/queue morph is in flight.
 * @param root0.isOpen - Whether the queue is the open surface (not pre-mounted only).
 * @param root0.isWide - Whether the queue is the wide side panel (no compact cover row).
 * @param root0.morphProgress - Queue morph progress forwarded to the sticky band copy.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.onOpenHistory - Opens the history page (non-touch entry).
 * @param root0.playlist - Queue playlist.
 * @param root0.scrollY - Live queue scroll offset.
 * @param root0.sheetContainerRef - Ref of the sheet container (web focus handoff).
 */
export const PlaylistInlineQueuePage = ({
  audio,
  blurhash,
  enterStyle,
  handleBandLayout,
  handleCoverLayout,
  headerBlockHeight,
  insets,
  isCascadeOpen,
  isMorphing,
  isOpen,
  isWide = false,
  morphProgress,
  onAddToPlaylist,
  onOpenHistory,
  playlist,
  scrollY,
  sheetContainerRef,
}: {
  audio: AudioPlayerData
  blurhash?: null | string
  enterStyle: AnimatedStyle<ViewStyle>
  handleBandLayout: (event: LayoutChangeEvent) => void
  handleCoverLayout: (event: LayoutChangeEvent) => void
  headerBlockHeight: number
  insets: { left: number; right: number; top: number }
  isCascadeOpen: boolean
  isMorphing: boolean
  isOpen: boolean
  isWide?: boolean
  morphProgress: SharedValue<number>
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onOpenHistory?: () => void
  playlist: PlaylistData
  scrollY: SharedValue<number>
  sheetContainerRef?: React.RefObject<null | ViewInstance>
}) => (
  <PlaylistInlineList
    isOpen={isOpen}
    isWide={isWide}
    scrollY={scrollY}
    playlist={playlist}
    enterStyle={enterStyle}
    currentAudioId={audio.id}
    isCascadeOpen={isCascadeOpen}
    onAddToPlaylist={onAddToPlaylist}
    isQueueActive={isOpen || isMorphing}
    isListSettled={!isMorphing && isOpen}
    headerBlockHeight={headerBlockHeight}
    sheetContainerRef={sheetContainerRef}
    listHeader={
      <View
        ref={markListFocusExcluded}
        onLayout={handleCoverLayout}
        testID='playlist-inline-cover-block'
      >
        {isWide ? null : <CompactPlaylistCoverRow />}
      </View>
    }
    stickyHeader={
      <PlaylistInlineStickyBand
        insets={insets}
        isWide={isWide}
        scrollY={scrollY}
        blurhash={blurhash}
        playlist={playlist}
        enterStyle={enterStyle}
        onLayout={handleBandLayout}
        morphProgress={morphProgress}
        onOpenHistory={onOpenHistory}
      />
    }
  />
)
