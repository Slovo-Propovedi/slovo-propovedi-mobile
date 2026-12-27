import { useAction, useAtom } from '@reatom/npm-react'
import { type OpaqueColorValue, type StyleProp, type ViewStyle } from 'react-native'
import { currentAudioAtom, currentPlaylistAtom, setCurrentAudioAction } from '../model'
import { type FullscreenTransportChrome } from './FullscreenControls.types'
import { PlayerControls } from './PlayerControls/PlayerControls'
import {
  type ControlsNames,
  type PlayerControlsFocusSlots,
  type PlayerControlsSize,
} from './PlayerControls/PlayerControls.types'

type PlayerControlsVariant = 'default' | 'fullscreen'

export const SermonPlayerControls = ({
  chrome,
  color,
  excludeButtons,
  focusSlots,
  onLongPressSeek,
  onPressOutSeek,
  prevNextSize,
  size,
  style,
  variant,
}: {
  /** Fullscreen-only persistent transport slot overrides and colour styling. */
  chrome?: FullscreenTransportChrome
  /** Icon tint for the default (non-fullscreen) variant; fullscreen keeps its white icons. */
  color?: OpaqueColorValue | string
  excludeButtons?: ControlsNames[]
  /** Native D-pad focus gate props per transport button. */
  focusSlots?: PlayerControlsFocusSlots
  onLongPressSeek?: (direction: 'backward' | 'forward') => void
  onPressOutSeek?: () => void
  /** Optional prev/next glyph size for the default variant; fullscreen ignores it. */
  prevNextSize?: number
  size?: PlayerControlsSize
  style?: StyleProp<ViewStyle>
  variant?: PlayerControlsVariant
}) => {
  const currentAudio = useAtom(currentAudioAtom)[0]
  const currentPlaylist = useAtom(currentPlaylistAtom)[0]
  const setCurrentAudio = useAction(setCurrentAudioAction)

  return (
    <PlayerControls
      size={size}
      style={style}
      color={color}
      chrome={chrome}
      variant={variant}
      focusSlots={focusSlots}
      currentAudio={currentAudio}
      prevNextSize={prevNextSize}
      excludeButtons={excludeButtons}
      onPressOutSeek={onPressOutSeek}
      currentPlaylist={currentPlaylist}
      onLongPressSeek={onLongPressSeek}
      setCurrentAudio={setCurrentAudio}
    />
  )
}
