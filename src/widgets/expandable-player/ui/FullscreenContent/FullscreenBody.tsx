import { useRef } from 'react'
import { type ViewInstance } from 'react-native'
import Animated from 'react-native-reanimated'
import { useFullscreenPlayerMarker } from 'shared/lib/tab-cycle'
import { useIsWideLayout } from 'shared/ui/layout'
import { resolveArtworkBlurhash } from '../../lib/resolveArtworkBlurhash'
import { playlistScrollYSv } from '../../model/playlistScrollY'
import { type FullscreenBodyProps } from './FullscreenBodyProps'
import { FullscreenMainArea } from './FullscreenMainArea'
import { useFullscreenTvInitialFocus } from './fullscreenTvFocusContext'
import { HeaderOverlay } from './HeaderOverlay'
import { PlayerControlsSection } from './PlayerControlsSection'
import { usePlaylistSheetFocusHandoff } from './usePlaylistSheetFocusHandoff'
import { usePlaylistSheetWebFocusHandoff } from './usePlaylistSheetWebFocusHandoff'
import { WideQueuePanel } from './WideQueuePanel'

// Fullscreen player layout: top chrome, middle area (cover or inline queue) and
// the pinned bottom transport block. Kept apart from FullscreenContent so the
// content component stays a thin hook/guard layer within the file cap.
export const FullscreenBody = ({
  audio,
  coverStyle,
  focusChain,
  fullStyle,
  handlers,
  headerStyle,
  insets,
  isExpanded,
  isExpandedSettled,
  isMorphing,
  morphProgress,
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
  const { mode } = useFullscreenTvInitialFocus()
  const sheetContainerRef = useRef<null | ViewInstance>(null)
  const playlistToggleRef = useRef<null | ViewInstance>(null)
  const isWide = useIsWideLayout()
  usePlaylistSheetFocusHandoff({
    isActive: mode === 'tv',
    isOpen: handlers.showPlaylist,
    toggleNode: focusChain?.getNode('playlist') ?? null,
  })
  usePlaylistSheetWebFocusHandoff({
    isOpen: handlers.showPlaylist,
    isSettled: !isMorphing,
    sheetContainerRef,
    toggleRef: playlistToggleRef,
  })
  // The cover stays on screen while the morph is in flight (and owns the
  // track row until it leaves at p=1). On wide the cover never leaves: the
  // queue slides in beside it as a right-hand panel.
  const showCover = isWide ? true : !handlers.showPlaylist || isMorphing
  const surfaceProps = {
    audio,
    blurhash: resolveArtworkBlurhash(audio, playlist),
    handlers,
    insets,
    isExpandedSettled,
    isMorphing,
    morphProgress,
    onAddToPlaylist,
    playlist,
    scrollY: playlistScrollYSv,
    sheetContainerRef,
  }

  return (
    <Animated.View
      ref={playerMarkerRef}
      pointerEvents='box-none'
      style={[styles.fullContainer, fullStyle]}
    >
      <HeaderOverlay
        styles={styles}
        insets={insets}
        progress={progress}
        style={headerStyle}
        onCollapse={onCollapse}
        helpFocus={focusChain?.help}
        collapseFocus={focusChain?.collapse}
      />
      <FullscreenMainArea
        {...surfaceProps}
        isWide={isWide}
        styles={styles}
        progress={progress}
        showCover={showCover}
        coverStyle={coverStyle}
      />
      <PlayerControlsSection
        audio={audio}
        styles={styles}
        insets={insets}
        isWide={isWide}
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
        morphProgress={morphProgress}
        onShowDetails={onOpenDetails}
        startSeek={handlers.startSeek}
        listMode={handlers.showPlaylist}
        onAddToPlaylist={onAddToPlaylist}
        setShowMenu={handlers.setShowMenu}
        visualState={handlers.visualState}
        playlistToggleRef={playlistToggleRef}
        onOpenSoundSettings={onOpenSoundSettings}
        onToggleCache={handlers.handleToggleCache}
        onOpenPlaylist={handlers.showPlaylist ? onClosePlaylist : handlers.handleOpenPlaylist}
      />
      {isWide && <WideQueuePanel {...surfaceProps} />}
    </Animated.View>
  )
}
