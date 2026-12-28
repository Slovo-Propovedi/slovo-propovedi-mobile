import { type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { type createStyles } from '../ExpandablePlayer/styles'
import { type FullscreenControlsFocus } from './fullscreenControlsFocus.types'
import { type FullscreenHandlers } from './useFullscreenHandlers'

/**
 * Props of the fullscreen player body. Lives in its own module so the body
 * component stays within the line cap.
 */
export interface FullscreenBodyProps {
  audio: AudioPlayerData
  coverStyle: AnimatedStyle<ViewStyle>
  /** Shared fullscreen controls focus chain (TV). */
  focusChain?: FullscreenControlsFocus
  fullStyle: AnimatedStyle<ViewStyle>
  handlers: FullscreenHandlers
  headerStyle: AnimatedStyle<ViewStyle>
  insets: { left: number; right: number; top: number }
  isExpanded: boolean
  isExpandedSettled: boolean
  /** Whether the cover ↔ queue morph is in flight. */
  isMorphing: boolean
  /** Queue morph progress (0 = cover, 1 = list). */
  morphProgress: SharedValue<number>
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onClosePlaylist: () => void
  onCollapse: () => void
  onOpenDetails: () => void
  onOpenSoundSettings: () => void
  playlist: PlaylistData
  /** Expand/collapse progress driving the fullscreen compensation layers. */
  progress: SharedValue<number>
  styles: ReturnType<typeof createStyles>
}
