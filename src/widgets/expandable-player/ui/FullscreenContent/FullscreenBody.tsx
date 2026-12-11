import { type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { getNextSermonInfo } from '../../lib/getNextSermonInfo'
import { resolveArtworkBlurhash } from '../../lib/resolveArtworkBlurhash'
import { usePlaylistTopBlockHide } from '../../model/usePlaylistTopBlockHide'
import { type createStyles } from '../ExpandablePlayer/styles'
import { type PlaylistMenuSlot } from '../PlaylistBottomSheet/PlaylistBottomSheet'
import { FullscreenMainArea } from './FullscreenMainArea'
import { HeaderOverlay } from './HeaderOverlay'
import { PlayerControlsSection } from './PlayerControlsSection'
import { PlayerEdgeFades } from './PlayerEdgeFades'
import { type FullscreenHandlers } from './useFullscreenHandlers'

/**
 * Fullscreen player layout: top chrome, middle area (cover or inline queue) and
 * the pinned bottom transport block. Kept apart from FullscreenContent so the
 * content component stays a thin hook/guard layer within the file cap.
 * @param root0 - Layout props.
 * @param root0.audio - Current sermon.
 * @param root0.coverStyle - Staged collapse opacity of the cover group.
 * @param root0.fullStyle - Whole-content expand/collapse fade.
 * @param root0.handlers - Fullscreen handlers/state bundle.
 * @param root0.headerStyle - Staged collapse opacity of the header group.
 * @param root0.insets - Applied safe-area insets.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.insets.top - Top safe-area inset.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.onClosePlaylist - Returns from the queue to the cover.
 * @param root0.onCollapse - Collapses the player (swipe/tap on the header).
 * @param root0.onOpenDetails - Opens the «Подробнее» overlay.
 * @param root0.onOpenSoundSettings - Opens the sound-settings sheet.
 * @param root0.playlist - Queue of the current context.
 * @param root0.playlistMenuComponent - Injected playlist header menu.
 * @param root0.styles - Fullscreen player styles.
 */
export const FullscreenBody = ({
  audio,
  coverStyle,
  fullStyle,
  handlers,
  headerStyle,
  insets,
  onAddToPlaylist,
  onClosePlaylist,
  onCollapse,
  onOpenDetails,
  onOpenSoundSettings,
  playlist,
  playlistMenuComponent,
  styles,
}: {
  audio: AudioPlayerData
  coverStyle: AnimatedStyle<ViewStyle>
  fullStyle: AnimatedStyle<ViewStyle>
  handlers: FullscreenHandlers
  headerStyle: AnimatedStyle<ViewStyle>
  insets: { left: number; right: number; top: number }
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onClosePlaylist: () => void
  onCollapse: () => void
  onOpenDetails: () => void
  onOpenSoundSettings: () => void
  playlist: PlaylistData
  playlistMenuComponent?: PlaylistMenuSlot
  styles: ReturnType<typeof createStyles>
}) => {
  const nextSermon = getNextSermonInfo(playlist, audio.id)
  // The queue list makes the next-sermon plate redundant while in list mode.
  const showNextSermon = !handlers.showPlaylist && nextSermon.hasNext
  // Shared with the inline queue: its offset hides the top block and header band.
  const playlistScrollY = useSharedValue(0)
  const headerScrollHide = usePlaylistTopBlockHide(playlistScrollY, handlers.showPlaylist)

  return (
    <Animated.View style={[styles.fullContainer, fullStyle]}>
      <HeaderOverlay
        styles={styles}
        insets={insets}
        style={headerStyle}
        currentAudioId={audio.id}
        collapseOnPan={onCollapse}
        collapseOnTap={onCollapse}
        scrollHide={headerScrollHide}
        hasNextSermon={showNextSermon}
        nextSermonTitle={nextSermon.title}
        closePlaylistOnSwipe={onClosePlaylist}
      />
      <PlayerEdgeFades />
      <FullscreenMainArea
        audio={audio}
        styles={styles}
        insets={insets}
        handlers={handlers}
        playlist={playlist}
        coverStyle={coverStyle}
        scrollY={playlistScrollY}
        onOpenDetails={onOpenDetails}
        onAddToPlaylist={onAddToPlaylist}
        onClosePlaylist={onClosePlaylist}
        onOpenSoundSettings={onOpenSoundSettings}
        playlistMenuComponent={playlistMenuComponent}
        blurhash={resolveArtworkBlurhash(audio, playlist)}
      />
      <PlayerControlsSection
        audio={audio}
        styles={styles}
        insets={insets}
        playlist={playlist}
        seekTo={handlers.seekTo}
        duration={handlers.duration}
        isCached={handlers.isCached}
        position={handlers.position}
        showMenu={handlers.showMenu}
        stopSeek={handlers.stopSeek}
        onShowDetails={onOpenDetails}
        startSeek={handlers.startSeek}
        listMode={handlers.showPlaylist}
        onAddToPlaylist={onAddToPlaylist}
        setShowMenu={handlers.setShowMenu}
        visualState={handlers.visualState}
        onOpenSoundSettings={onOpenSoundSettings}
        onToggleCache={handlers.handleToggleCache}
        onOpenPlaylist={handlers.handleOpenPlaylist}
      />
    </Animated.View>
  )
}
