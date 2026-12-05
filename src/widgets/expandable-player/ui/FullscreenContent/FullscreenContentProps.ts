import { type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { type createStyles } from '../ExpandablePlayer/styles'
import { type PlaylistMenuSlot } from '../PlaylistBottomSheet/PlaylistBottomSheet'

/**
 * Props of the fullscreen player content layer.
 *
 * Lives in its own module so FullscreenContent.tsx stays within the 130-line
 * cap without dropping the blank lines that separate its setup phases.
 */
export interface FullscreenContentProps {
  fullStyle: AnimatedStyle<ViewStyle>
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onClose: () => void
  playlistMenuComponent?: PlaylistMenuSlot
  /** Expand/collapse progress driving the staged group hiding. */
  progress: SharedValue<number>
  styles: ReturnType<typeof createStyles>
}
