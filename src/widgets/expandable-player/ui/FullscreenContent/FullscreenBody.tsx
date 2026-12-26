import { useRef } from 'react'
import { type ViewInstance } from 'react-native'
import Animated, { useSharedValue } from 'react-native-reanimated'
import { useFullscreenPlayerMarker } from 'shared/lib/tab-cycle'
import { resolveArtworkBlurhash } from '../../lib/resolveArtworkBlurhash'
import { playlistScrollYSv } from '../../model/playlistScrollY'
import { useMorphTransition } from '../../model/useMorphTransition'
import { type FullscreenBodyProps } from './FullscreenBodyProps'
import { FullscreenMainArea } from './FullscreenMainArea'
import { useFullscreenTvInitialFocus } from './fullscreenTvFocusContext'
import { HeaderOverlay } from './HeaderOverlay'
import { PlayerControlsSection } from './PlayerControlsSection'
import { useFullscreenControlsFocusChain } from './useFullscreenControlsFocusChain'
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
  onCollapse,
  onOpenDetails,
  onOpenSoundSettings,
  playlist,
  progress,
  styles,
}: FullscreenBodyProps) => {
  const playerMarkerRef = useFullscreenPlayerMarker(isExpanded)
  // Shared with the inline queue: the list's offset gates the pager pull
  // gesture, shifts the band copy and feeds the close morph hand-off.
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
      <HeaderOverlay
        styles={styles}
        insets={insets}
        progress={progress}
        style={headerStyle}
        onCollapse={onCollapse}
        helpFocus={focusChain.help}
        collapseFocus={focusChain.collapse}
      />
      <FullscreenMainArea
        audio={audio}
        styles={styles}
        insets={insets}
        handlers={handlers}
        playlist={playlist}
        progress={progress}
        showCover={showCover}
        travelY={morphTravelY}
        coverStyle={coverStyle}
        isMorphing={isMorphing}
        scrollY={playlistScrollYSv}
        morphProgress={morphProgress}
        onAddToPlaylist={onAddToPlaylist}
        sheetContainerRef={sheetContainerRef}
        blurhash={resolveArtworkBlurhash(audio, playlist)}
      />
      <PlayerControlsSection
        audio={audio}
        styles={styles}
        insets={insets}
        playlist={playlist}
        progress={progress}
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
