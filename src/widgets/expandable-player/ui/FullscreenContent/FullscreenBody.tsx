import { useRef } from 'react'
import { type ViewInstance, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useFullscreenPlayerMarker } from 'shared/lib/tab-cycle'
import { resolveArtworkBlurhash } from '../../lib/resolveArtworkBlurhash'
import { type PlaylistMenuSlot } from '../../model/PlaylistMenuSlot'
import { playlistScrollYSv } from '../../model/playlistScrollY'
import { useMorphTransition } from '../../model/useMorphTransition'
import { type createStyles } from '../ExpandablePlayer/styles'
import { FullscreenMainArea } from './FullscreenMainArea'
import { useFullscreenTvInitialFocus } from './fullscreenTvFocusContext'
import { HeaderOverlay } from './HeaderOverlay'
import { PlayerControlsSection } from './PlayerControlsSection'
import { PlayerEdgeFades } from './PlayerEdgeFades'
import { useFullscreenControlsFocusChain } from './useFullscreenControlsFocusChain'
import { type FullscreenHandlers } from './useFullscreenHandlers'
import { usePlaylistSheetFocusHandoff } from './usePlaylistSheetFocusHandoff'
import { usePlaylistSheetWebFocusHandoff } from './usePlaylistSheetWebFocusHandoff'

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
  isExpanded,
  onAddToPlaylist,
  onClosePlaylist,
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
  isExpanded: boolean
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onClosePlaylist: () => void
  onOpenDetails: () => void
  onOpenSoundSettings: () => void
  playlist: PlaylistData
  playlistMenuComponent?: PlaylistMenuSlot
  styles: ReturnType<typeof createStyles>
}) => {
  const playerMarkerRef = useFullscreenPlayerMarker(isExpanded)
  // Shared with the inline queue and the close pan: the list's offset gates the
  // downward close gesture and hides the compact row in list mode.
  const { isMorphing, progress: morphProgress } = useMorphTransition(handlers.showPlaylist)
  const morphTravelY = useSharedValue(0)
  const { mode } = useFullscreenTvInitialFocus()
  const focusChain = useFullscreenControlsFocusChain(mode === 'tv')
  const sheetContainerRef = useRef<null | ViewInstance>(null)
  const playlistToggleRef = useRef<null | ViewInstance>(null)
  usePlaylistSheetFocusHandoff({
    isActive: mode === 'tv',
    isOpen: handlers.showPlaylist,
    toggleNode: focusChain.getNode('playlist'),
  })
  usePlaylistSheetWebFocusHandoff({
    isOpen: handlers.showPlaylist,
    isSettled: !isMorphing,
    sheetContainerRef,
    toggleRef: playlistToggleRef,
  })
  // The cover stays on screen while the morph is in flight (and owns the
  // track row until it leaves at p=1).
  const showCover = !handlers.showPlaylist || isMorphing

  return (
    <Animated.View ref={playerMarkerRef} style={[styles.fullContainer, fullStyle]}>
      <HeaderOverlay styles={styles} insets={insets} style={headerStyle} />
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
        scrollY={playlistScrollYSv}
        morphProgress={morphProgress}
        onAddToPlaylist={onAddToPlaylist}
        sheetContainerRef={sheetContainerRef}
        playlistMenuComponent={playlistMenuComponent}
        blurhash={resolveArtworkBlurhash(audio, playlist)}
      />
      <PlayerControlsSection
        audio={audio}
        styles={styles}
        insets={insets}
        playlist={playlist}
        focusChain={focusChain}
        seekTo={handlers.seekTo}
        showTrackInfo={showCover}
        tapSeek={handlers.tapSeek}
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
        playlistToggleRef={playlistToggleRef}
        onOpenSoundSettings={onOpenSoundSettings}
        onToggleCache={handlers.handleToggleCache}
        onOpenPlaylist={handlers.showPlaylist ? onClosePlaylist : handlers.handleOpenPlaylist}
      />
    </Animated.View>
  )
}
