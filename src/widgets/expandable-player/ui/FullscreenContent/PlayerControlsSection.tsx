import { View } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { type TrackCacheVisualState } from 'entities/offline-cache'
import { isSyntheticPlaylist } from 'entities/player'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useBarBottomPadding } from 'shared/ui/layout'
import { type createStyles } from '../ExpandablePlayer/styles'
import { BoundaryHint } from './BoundaryHint'
import { PlayerActionsRow } from './PlayerActionsRow'
import { PlayerControlsRow } from './PlayerControlsRow'
import { playerLateralGutter } from './playerLateralGutter'
import { PlayerProgressSection } from './PlayerProgressSection'
import { TrackInfoRow } from './TrackInfoRow'

export const PlayerControlsSection = ({
  audio,
  duration,
  insets,
  isCached,
  listMode = false,
  onAddToPlaylist,
  onOpenPlaylist,
  onOpenSoundSettings,
  onShowDetails,
  onToggleCache,
  playlist,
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
}: {
  audio: AudioPlayerData
  duration: number
  insets: { left: number; right: number }
  isCached: boolean
  /** Inline queue mode: the track row moves to the compact queue header. */
  listMode?: boolean
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onOpenPlaylist: () => void
  onOpenSoundSettings: () => void
  onShowDetails: () => void
  onToggleCache: () => void
  playlist: PlaylistData
  position: number
  seekTo: (position: number) => void
  setShowMenu: (show: boolean) => void
  showMenu: boolean
  showTrackInfo?: boolean
  startSeek: (direction: 'backward' | 'forward') => void
  stopSeek: () => void
  styles: ReturnType<typeof createStyles>
  tapSeek: (direction: 'backward' | 'forward') => void
  trackInfoProgress: SharedValue<number>
  trackInfoTravelY: SharedValue<number>
  visualState: TrackCacheVisualState
}) => {
  const bottomPadding = useBarBottomPadding()
  // In list mode the button turns the queue back into the cover, so it stays
  // enabled even for a synthetic context that has no playlist to open.
  const canOpenPlaylist = listMode || !isSyntheticPlaylist(playlist, audio.id)
  const gutter = playerLateralGutter(insets)

  return (
    <View
      style={[
        styles.bottomContentContainer,
        {
          paddingBottom: bottomPadding,
          paddingLeft: gutter.left,
          paddingRight: gutter.right,
        },
      ]}
    >
      {showTrackInfo && (
        <TrackInfoRow
          audio={audio}
          styles={styles}
          playlist={playlist}
          travelY={trackInfoTravelY}
          progress={trackInfoProgress}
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
      />
      <View style={styles.controlsArea}>
        <BoundaryHint styles={styles} />
        <PlayerControlsRow styles={styles} stopSeek={stopSeek} startSeek={startSeek} />
        <PlayerActionsRow
          audio={audio}
          styles={styles}
          isCached={isCached}
          showMenu={showMenu}
          visualState={visualState}
          isPlaylistOpen={listMode}
          setShowMenu={setShowMenu}
          onShowDetails={onShowDetails}
          onToggleCache={onToggleCache}
          onOpenPlaylist={onOpenPlaylist}
          onAddToPlaylist={onAddToPlaylist}
          canOpenPlaylist={canOpenPlaylist}
          onOpenSoundSettings={onOpenSoundSettings}
          playlistCoverColor={playlist.cover?.primaryColor}
        />
      </View>
    </View>
  )
}
