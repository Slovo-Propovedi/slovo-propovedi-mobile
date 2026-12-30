import { Platform, View, type ViewInstance } from 'react-native'
import { isSyntheticPlaylist } from 'entities/player'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { useFocusTarget, useFocusTargetRegistration } from 'shared/lib/list-navigation'
import { getWideFullscreenColumnWidth } from '../../lib/wideFullscreenPlayerLayout'
import { usePlayerWindowSize } from '../../model/usePlayerWindowSize'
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
  isWide = false,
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
  visualState,
}: PlayerControlsSectionProps) => {
  const { width: windowWidth } = usePlayerWindowSize()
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
  const { actionFocus } = getControlsSectionFocus(focusChain)

  return (
    <View
      pointerEvents='box-none'
      style={[
        styles.controlsColumn,
        isWide && { maxWidth: getWideFullscreenColumnWidth(windowWidth) },
      ]}
    >
      {showTrackInfo && <TrackInfoRow styles={styles} />}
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
      <View pointerEvents='box-none' style={styles.controlsArea}>
        <BoundaryHint styles={styles} />
        <PlayerControlsRow styles={styles} />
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
    </View>
  )
}
