import { type OpaqueColorValue, type StyleProp, type ViewStyle } from 'react-native'
import { type PlaylistData } from 'entities/playlist/@x/player'
import { type AudioPlayerData } from 'entities/sermon/@x/player'
import { useGuardedTogglePlay } from '../../lib/useGuardedTogglePlay'
import { usePlayer } from '../../lib/usePlayer'
import { usePlayerState } from '../../lib/usePlayerState'
import { FullscreenControls } from '../FullscreenControls'
import { type FullscreenTransportChrome } from '../FullscreenControls.types'
import { DefaultControls } from './DefaultControls'
import {
  type ControlsNames,
  type PlayerControlsFocusSlots,
  PlayerControlsSize,
} from './PlayerControls.types'
import { usePlayerControlSizes } from './usePlayerControlSizes'
import { usePlayerToggleTrack } from './usePlayerToggleTrack'
import { usePlayerTrackState } from './usePlayerTrackState'

type PlayerControlsVariant = 'default' | 'fullscreen'

export const PlayerControls = ({
  chrome,
  color,
  currentAudio,
  currentPlaylist,
  excludeButtons,
  focusSlots,
  onLongPressSeek,
  onPressOutSeek,
  prevNextSize,
  setCurrentAudio,
  size = PlayerControlsSize.Large,
  style,
  variant = 'default',
}: {
  /** Fullscreen-only persistent transport slot overrides and colour styling. */
  chrome?: FullscreenTransportChrome
  /** Icon tint for the default (non-fullscreen) variant; fullscreen keeps its white icons. */
  color?: OpaqueColorValue | string
  currentAudio: AudioPlayerData | null
  currentPlaylist: null | PlaylistData
  excludeButtons?: ControlsNames[]
  /** Native D-pad focus gate props per transport button. */
  focusSlots?: PlayerControlsFocusSlots
  onLongPressSeek?: (direction: 'backward' | 'forward') => void
  onPressOutSeek?: () => void
  /** Optional prev/next glyph size for the default variant; fullscreen ignores it. */
  prevNextSize?: number
  setCurrentAudio: (audio: AudioPlayerData) => Promise<unknown>
  size?: PlayerControlsSize
  style?: StyleProp<ViewStyle>
  variant?: PlayerControlsVariant
}) => {
  const { play, replaceAudio, seekTo, setLockScreenMetadata } = usePlayer()

  const { isBuffering, isPlaying } = usePlayerState()

  const { togglePlay } = useGuardedTogglePlay()

  const { hasValidPlaylist, index } = usePlayerTrackState({
    currentAudio,
    currentPlaylist,
  })

  const { buttonSize, isFullscreen, playButtonSize } = usePlayerControlSizes({
    size,
    variant,
  })

  const toggleTrack = usePlayerToggleTrack({
    currentPlaylist,
    hasValidPlaylist,
    index,
    play,
    replaceAudio,
    seekTo,
    setCurrentAudio,
    setLockScreenMetadata,
  })

  // Issue #67: кнопки не отключаем на границах плейлиста — long-press перемотка
  // должна работать всегда; тап на границе — безопасный no-op (guard в usePlayerToggleTrack).
  const isTrackButtonDisabled = !currentAudio

  const renderFullscreenControls = () => (
    <FullscreenControls
      style={style}
      chrome={chrome}
      isPlaying={isPlaying}
      buttonSize={buttonSize}
      togglePlay={togglePlay}
      focusSlots={focusSlots}
      isBuffering={isBuffering}
      toggleTrack={toggleTrack}
      excludeButtons={excludeButtons}
      onPressOutSeek={onPressOutSeek}
      playButtonSize={playButtonSize}
      onLongPressSeek={onLongPressSeek}
      isTrackButtonDisabled={isTrackButtonDisabled}
    />
  )

  const renderDefaultControls = () => (
    <DefaultControls
      size={size}
      style={style}
      color={color}
      isPlaying={isPlaying}
      focusSlots={focusSlots}
      togglePlay={togglePlay}
      isBuffering={isBuffering}
      toggleTrack={toggleTrack}
      prevNextSize={prevNextSize}
      excludeButtons={excludeButtons}
      hasCurrentAudio={!!currentAudio}
      isTrackButtonDisabled={isTrackButtonDisabled}
    />
  )

  if (isFullscreen) return renderFullscreenControls()

  return renderDefaultControls()
}
