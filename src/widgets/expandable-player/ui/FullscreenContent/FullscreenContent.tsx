import { type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { useOrientationInsets } from 'shared/ui/layout'
import { getNextSermonInfo } from '../../lib/getNextSermonInfo'
import { resolveArtworkBlurhash } from '../../lib/resolveArtworkBlurhash'
import { type createStyles } from '../ExpandablePlayer/styles'
import { type PlaylistMenuSlot } from '../PlaylistBottomSheet/PlaylistBottomSheet'
import { FullscreenSheets } from './FullscreenSheets'
import { HeaderOverlay } from './HeaderOverlay'
import { PlayerControlsSection } from './PlayerControlsSection'
import { PlayerEdgeFades } from './PlayerEdgeFades'
import { PlayerMiddleArea } from './PlayerMiddleArea'
import { useFullscreenContentHandlers } from './useFullscreenContentHandlers'
import { useFullscreenHandlers } from './useFullscreenHandlers'
import { usePlayerKeyboardSeek } from './usePlayerKeyboardSeek'

export const FullscreenContent = ({
  fullStyle,
  onAddToPlaylist,
  onClose,
  playlistMenuComponent,
  styles,
}: {
  fullStyle: AnimatedStyle<ViewStyle>
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onClose: () => void
  playlistMenuComponent?: PlaylistMenuSlot
  styles: ReturnType<typeof createStyles>
}) => {
  const insets = useOrientationInsets()
  const {
    audio,
    duration,
    handleCollapse,
    handleOpenPlaylist,
    handleToggleCache,
    handleTogglePlay,
    isCached,
    playlist,
    playlistSheetRef,
    position,
    seekTo,
    setShowDetails,
    setShowMenu,
    setShowPlaylist,
    setShowSoundSettings,
    showDetails,
    showMenu,
    showPlaylist,
    showSoundSettings,
    startSeek,
    stopSeek,
    tapSeek,
    visualState,
  } = useFullscreenHandlers()

  const { handleClosePlaylist, handleCloseSoundSettings, handleCollapsePress } =
    useFullscreenContentHandlers(handleCollapse, onClose, setShowPlaylist, setShowSoundSettings)
  usePlayerKeyboardSeek({
    collapsePlayer: handleCollapsePress,
    startSeek,
    stopSeek,
    tapSeek,
    togglePlay: handleTogglePlay,
  })

  if (!audio || !playlist) return null
  const nextSermon = getNextSermonInfo(playlist, audio.id)

  return (
    <>
      <Animated.View style={[styles.fullContainer, fullStyle]}>
        <HeaderOverlay
          styles={styles}
          insets={insets}
          currentAudioId={audio.id}
          hasNextSermon={nextSermon.hasNext}
          nextSermonTitle={nextSermon.title}
          collapseOnPan={handleCollapsePress}
          collapseOnTap={handleCollapsePress}
          closePlaylistOnSwipe={() => showPlaylist && setShowPlaylist(false)}
        />
        <PlayerEdgeFades />
        <PlayerMiddleArea
          audio={audio}
          styles={styles}
          insets={insets}
          tapSeek={tapSeek}
          stopSeek={stopSeek}
          startSeek={startSeek}
          showDetails={showDetails}
          onTogglePlay={handleTogglePlay}
          onCloseDetails={() => setShowDetails(false)}
          blurhash={resolveArtworkBlurhash(audio, playlist)}
        />
        <PlayerControlsSection
          audio={audio}
          seekTo={seekTo}
          styles={styles}
          insets={insets}
          duration={duration}
          isCached={isCached}
          playlist={playlist}
          position={position}
          showMenu={showMenu}
          stopSeek={stopSeek}
          startSeek={startSeek}
          setShowMenu={setShowMenu}
          visualState={visualState}
          onAddToPlaylist={onAddToPlaylist}
          onToggleCache={handleToggleCache}
          onOpenPlaylist={handleOpenPlaylist}
          onShowDetails={() => setShowDetails(true)}
          onOpenSoundSettings={() => setShowSoundSettings(true)}
        />
      </Animated.View>
      <FullscreenSheets
        playlist={playlist}
        showPlaylist={showPlaylist}
        onAddToPlaylist={onAddToPlaylist}
        closePlaylist={handleClosePlaylist}
        playlistSheetRef={playlistSheetRef}
        showSoundSettings={showSoundSettings}
        closeSoundSettings={handleCloseSoundSettings}
        playlistMenuComponent={playlistMenuComponent}
      />
    </>
  )
}
