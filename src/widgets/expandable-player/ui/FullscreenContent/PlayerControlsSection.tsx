import { useState } from 'react'
import { Text, View } from 'react-native'
import { type TrackCacheVisualState } from 'entities/offline-cache'
import { isSyntheticPlaylist } from 'entities/player'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { millisToMinutesAndSeconds } from 'shared/lib/player'
import { MovingText } from 'shared/ui'
import { useBarBottomPadding } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'
import { getPlayerSubtitle } from '../../lib/getPlayerSubtitle'
import { type createStyles } from '../ExpandablePlayer/styles'
import { BoundaryHint } from './BoundaryHint'
import { FullscreenDownloadProgressBar } from './FullscreenDownloadProgressBar'
import { PlayerActionsRow } from './PlayerActionsRow'
import { PlayerControlsRow } from './PlayerControlsRow'
import { PlayerFavoriteButtons } from './PlayerFavoriteButtons'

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
  startSeek,
  stopSeek,
  styles,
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
  startSeek: (direction: 'backward' | 'forward') => void
  stopSeek: () => void
  styles: ReturnType<typeof createStyles>
  visualState: TrackCacheVisualState
}) => {
  const bottomPadding = useBarBottomPadding()
  const subtitle = getPlayerSubtitle(audio, playlist)
  // In list mode the button turns the queue back into the cover, so it stays
  // enabled even for a synthetic context that has no playlist to open.
  const canOpenPlaylist = listMode || !isSyntheticPlaylist(playlist, audio.id)
  const [previewPosition, setPreviewPosition] = useState<null | number>(null)

  return (
    <View
      style={[
        styles.bottomContentContainer,
        {
          paddingBottom: bottomPadding,
          paddingLeft: INDENTS.medium + insets.left,
          paddingRight: INDENTS.medium + insets.right,
        },
      ]}
    >
      {!listMode && (
        <View style={styles.trackInfoRow}>
          <View style={styles.trackInfoTextContainer}>
            <MovingText
              autoStart
              centerWhenStatic
              text={audio.title || ''}
              style={styles.trackTitle}
            />
            <Text style={styles.artistName}>{subtitle}</Text>
          </View>
          <PlayerFavoriteButtons audio={audio} styles={styles} onAddToPlaylist={onAddToPlaylist} />
        </View>
      )}
      <View style={styles.progressRow}>
        <Text style={styles.timeText}>
          {millisToMinutesAndSeconds(previewPosition ?? position)}
        </Text>
        <View style={styles.progressBarContainer}>
          <FullscreenDownloadProgressBar
            hideTime
            duration={duration}
            position={position}
            audioUrl={audio.audioUrl}
            onSeek={p => void seekTo(p)}
            onPreviewChange={setPreviewPosition}
          />
        </View>
        <Text style={styles.timeText}>{millisToMinutesAndSeconds(duration)}</Text>
      </View>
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
          canOpenPlaylist={canOpenPlaylist}
          onOpenSoundSettings={onOpenSoundSettings}
          playlistCoverColor={playlist.cover?.primaryColor}
        />
      </View>
    </View>
  )
}
