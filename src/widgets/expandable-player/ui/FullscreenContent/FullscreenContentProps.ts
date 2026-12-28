import { type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { type createStyles } from '../ExpandablePlayer/styles'
import { type FullscreenControlsFocus } from './fullscreenControlsFocus.types'

/**
 * Props of the fullscreen player content layer.
 *
 * Lives in its own module so FullscreenContent.tsx stays within the 130-line
 * cap without dropping the blank lines that separate its setup phases.
 */
export interface FullscreenContentProps {
  /** Shared fullscreen controls focus chain (TV). */
  focusChain?: FullscreenControlsFocus
  fullStyle: AnimatedStyle<ViewStyle>
  /** Whether the player is expanded (not in the collapse grace window). */
  isExpanded: boolean
  /** Settled expand state: false while the expand flight reveals stages. */
  isExpandedSettled?: boolean
  /** Whether the cover ↔ queue morph is in flight. */
  isMorphing?: boolean
  /** Queue morph progress (0 = cover, 1 = list). */
  morphProgress?: SharedValue<number>
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onClose: () => void
  /** Expand/collapse progress driving the staged group hiding. */
  progress: SharedValue<number>
  styles: ReturnType<typeof createStyles>
}
