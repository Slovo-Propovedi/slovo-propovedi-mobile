import { type ViewStyle } from 'react-native'
import { type AnimatedStyle } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { type PlaylistMenuSlot } from '../../model/PlaylistMenuSlot'
import { type createStyles } from '../ExpandablePlayer/styles'
import { type FullscreenHandlers } from './useFullscreenHandlers'

/**
 * Props of the fullscreen player body. Lives in its own module so the body
 * component stays within the line cap.
 */
export interface FullscreenBodyProps {
  audio: AudioPlayerData
  coverStyle: AnimatedStyle<ViewStyle>
  fullStyle: AnimatedStyle<ViewStyle>
  handlers: FullscreenHandlers
  headerStyle: AnimatedStyle<ViewStyle>
  insets: { left: number; right: number; top: number }
  isExpanded: boolean
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onClosePlaylist: () => void
  onCollapse: () => void
  onOpenDetails: () => void
  onOpenSoundSettings: () => void
  playlist: PlaylistData
  playlistMenuComponent?: PlaylistMenuSlot
  styles: ReturnType<typeof createStyles>
}
