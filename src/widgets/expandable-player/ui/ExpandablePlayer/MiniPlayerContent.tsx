import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { type ThemeColors } from 'shared/ui/theme'
import { MiniDownloadProgress } from './MiniDownloadProgress'
import { MiniPlayerTrackInfo } from './MiniPlayerTrackInfo'
import { MiniPlayerTransport } from './MiniPlayerTransport'
import { MiniPlayerWideRow } from './MiniPlayerWideRow'
import { type createMiniStyles } from './miniStyles'

/**
 * Inner content of the mini pill: the wide toolbar or the compact row, with
 * the thin download strip below both. Kept apart from `MiniPlayer` so its host
 * and focus-gate wiring fits the file budget.
 * @param root0 - Pill content props.
 * @param root0.audio - Current track audio.
 * @param root0.currentTheme - Active theme colors.
 * @param root0.isWideLayout - Whether the wide toolbar layout is active.
 * @param root0.miniStyles - Pill styles built for the active theme.
 * @param root0.onPlayPause - Play/pause toggle handler.
 * @param root0.playing - Whether playback is active.
 * @param root0.playlist - Current playlist, if any.
 * @param root0.showSpinner - Whether the transport shows the buffering spinner.
 */
export const MiniPlayerContent = ({
  audio,
  currentTheme,
  isWideLayout,
  miniStyles,
  onPlayPause,
  playing,
  playlist,
  showSpinner,
}: {
  audio: AudioPlayerData
  currentTheme: ThemeColors
  isWideLayout: boolean
  miniStyles: ReturnType<typeof createMiniStyles>
  onPlayPause: () => Promise<void>
  playing: boolean
  playlist: null | PlaylistData
  showSpinner: boolean
}) => (
  <>
    {isWideLayout ? (
      <MiniPlayerWideRow audio={audio} playlist={playlist} miniStyles={miniStyles} />
    ) : (
      <>
        <MiniPlayerTrackInfo
          audio={audio}
          playlist={playlist}
          miniStyles={miniStyles}
          textColor={currentTheme.text}
        />
        <MiniPlayerTransport
          playing={playing}
          miniStyles={miniStyles}
          onPlayPause={onPlayPause}
          showSpinner={showSpinner}
          currentTheme={currentTheme}
        />
      </>
    )}
    <MiniDownloadProgress miniStyles={miniStyles} audioUrl={audio.audioUrl} />
  </>
)
