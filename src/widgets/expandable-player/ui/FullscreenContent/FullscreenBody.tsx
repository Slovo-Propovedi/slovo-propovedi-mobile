import { type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { getNextSermonInfo } from '../../lib/getNextSermonInfo'
import { resolveArtworkBlurhash } from '../../lib/resolveArtworkBlurhash'
import { type PlaylistMenuSlot } from '../../model/PlaylistMenuSlot'
import { useMorphTransition } from '../../model/useMorphTransition'
import { type createStyles } from '../ExpandablePlayer/styles'
import { FullscreenMainArea } from './FullscreenMainArea'
import { HeaderOverlay } from './HeaderOverlay'
import { PlayerControlsSection } from './PlayerControlsSection'
import { PlayerEdgeFades } from './PlayerEdgeFades'
import { type FullscreenHandlers } from './useFullscreenHandlers'

// Fullscreen player layout: top chrome, middle area (cover or inline queue) and
// the pinned bottom transport block. Kept apart from FullscreenContent so the
// content component stays a thin hook/guard layer within the file cap.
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
  // Shared with the inline queue, whose offset hides the compact row in list mode.
  const playlistScrollY = useSharedValue(0)
  const { isMorphing, progress: morphProgress } = useMorphTransition(handlers.showPlaylist)
  const morphTravelY = useSharedValue(0)
  // The cover stays on screen while the morph is in flight (and owns the
  // next-sermon plate until it leaves at p=1).
  const showCover = !handlers.showPlaylist || isMorphing
  const showNextSermon = showCover && nextSermon.hasNext

  return (
    <Animated.View style={[styles.fullContainer, fullStyle]}>
      <HeaderOverlay
        styles={styles}
        insets={insets}
        style={headerStyle}
        currentAudioId={audio.id}
        collapseOnPan={onCollapse}
        collapseOnTap={onCollapse}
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
        showCover={showCover}
        travelY={morphTravelY}
        coverStyle={coverStyle}
        isMorphing={isMorphing}
        scrollY={playlistScrollY}
        morphProgress={morphProgress}
        onAddToPlaylist={onAddToPlaylist}
        playlistMenuComponent={playlistMenuComponent}
        blurhash={resolveArtworkBlurhash(audio, playlist)}
      />
      <PlayerControlsSection
        audio={audio}
        styles={styles}
        insets={insets}
        playlist={playlist}
        seekTo={handlers.seekTo}
        showTrackInfo={showCover}
        duration={handlers.duration}
        isCached={handlers.isCached}
        position={handlers.position}
        showMenu={handlers.showMenu}
        stopSeek={handlers.stopSeek}
        onShowDetails={onOpenDetails}
        startSeek={handlers.startSeek}
        trackInfoTravelY={morphTravelY}
        listMode={handlers.showPlaylist}
        trackInfoProgress={morphProgress}
        onAddToPlaylist={onAddToPlaylist}
        setShowMenu={handlers.setShowMenu}
        visualState={handlers.visualState}
        onOpenSoundSettings={onOpenSoundSettings}
        onToggleCache={handlers.handleToggleCache}
        onOpenPlaylist={handlers.showPlaylist ? onClosePlaylist : handlers.handleOpenPlaylist}
      />
    </Animated.View>
  )
}
