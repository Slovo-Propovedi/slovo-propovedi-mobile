import { Platform, View, type ViewInstance } from 'react-native'
import { isSyntheticPlaylist } from 'entities/player'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { useFocusTarget, useFocusTargetRegistration } from 'shared/lib/list-navigation'
import { BoundaryHint } from './BoundaryHint'
import { getControlsSectionFocus } from './controlsSectionFocus'
import { PlayerActionsRow } from './PlayerActionsRow'
import { PlayerControlsRow } from './PlayerControlsRow'
import { type PlayerControlsSectionProps } from './PlayerControlsSection.types'
import { PlayerProgressSection } from './PlayerProgressSection'
import { TrackInfoRow } from './TrackInfoRow'

export const PlayerControlsContent = ({
  audio,
  duration,
  focusChain,
  isCached,
  listMode = false,
  onAddToPlaylist,
  onOpenPlaylist,
  onOpenSoundSettings,
  onShowDetails,
  onToggleCache,
  playlist,
  playlistToggleRef,
  position,
  seekTo,
  setShowMenu,
  showMenu,
  showTrackInfo = !listMode,
  startSeek,
  stopSeek,
  styles,
  tapSeek,
  trackInfoProgress,
  trackInfoTravelY,
  visualState,
}: PlayerControlsSectionProps) => {
  // In list mode the button turns the queue back into the cover, so it stays
  // enabled even for a synthetic context that has no playlist to open.
  const canOpenPlaylist = listMode || !isSyntheticPlaylist(playlist, audio.id)
  const sheetListTarget = useFocusTarget('sheetList')
  const registerSheetControls = useFocusTargetRegistration('sheetControls')
  const progressChain = focusChain?.progressBar
  const progressFocusRef = useMergedRef<ViewInstance>(
    progressChain?.ref ?? registerSheetControls,
    registerSheetControls,
  )
  const webListProgressFocus =
    Platform.OS === 'web' && listMode ? { ref: registerSheetControls } : progressChain
  const progressFocus =
    listMode && progressChain
      ? { ...progressChain, nextFocusUp: sheetListTarget, ref: progressFocusRef }
      : webListProgressFocus
  const { actionFocus, controlFocus, favoriteFocus } = getControlsSectionFocus(focusChain)

  return (
    <>
      {showTrackInfo && (
        <TrackInfoRow
          audio={audio}
          styles={styles}
          playlist={playlist}
          travelY={trackInfoTravelY}
          progress={trackInfoProgress}
          favoriteFocus={favoriteFocus}
          onAddToPlaylist={onAddToPlaylist}
        />
      )}
      <PlayerProgressSection
        audio={audio}
        seekTo={seekTo}
        styles={styles}
        tapSeek={tapSeek}
        duration={duration}
        position={position}
        stopSeek={stopSeek}
        startSeek={startSeek}
        progressFocus={progressFocus}
        durationFocus={focusChain?.duration}
      />
      <View style={styles.controlsArea}>
        <BoundaryHint styles={styles} />
        <PlayerControlsRow
          styles={styles}
          stopSeek={stopSeek}
          startSeek={startSeek}
          controlFocus={controlFocus}
        />
        <PlayerActionsRow
          audio={audio}
          styles={styles}
          isCached={isCached}
          showMenu={showMenu}
          actionFocus={actionFocus}
          visualState={visualState}
          isPlaylistOpen={listMode}
          setShowMenu={setShowMenu}
          onShowDetails={onShowDetails}
          onToggleCache={onToggleCache}
          onOpenPlaylist={onOpenPlaylist}
          onAddToPlaylist={onAddToPlaylist}
          canOpenPlaylist={canOpenPlaylist}
          playlistToggleRef={playlistToggleRef}
          onOpenSoundSettings={onOpenSoundSettings}
          playlistCoverColor={playlist.cover?.primaryColor}
        />
      </View>
    </>
  )
}
