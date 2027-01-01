import { type ViewStyle } from 'react-native'
import { type GestureType } from 'react-native-gesture-handler'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { type ThemeColors } from 'shared/ui/theme'
import { type MiniPillFocusGate } from './miniPillFocusContext'
import { type createMiniStyles } from './miniStyles'

export interface MiniPlayerProps {
  audio: AudioPlayerData
  /** Bar state the pill rests in: collapsed mirrors the artwork inset on both sides. */
  barCollapsed: boolean
  currentTheme: ThemeColors
  /** Shared mini-pill D-pad gate when the player owns it above the pill layer. */
  focusGate?: MiniPillFocusGate
  /** Fullscreen sheet covers the pill: keep its controls inert and unannounced. */
  isCovered?: boolean
  // Theme flag for the shared glass recipe; the container paints the substrate.
  isLight: boolean
  /** Tucked under the focused search row: any own shadow would bleed around it. */
  isTucked?: boolean
  miniBarRestingStyle: ViewStyle
  miniBarStyle: AnimatedStyle<ViewStyle>
  miniPan: GestureType
  miniStyles: ReturnType<typeof createMiniStyles>
  /** Opens the add-to-playlist picker from the pill's player menu. */
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onPress: () => void
  playlist: null | PlaylistData
  /** Expand/collapse progress driving the early pill-content fade. */
  progress: SharedValue<number>
  /** Slide-down offset that tucks the pill under the focused search row. */
  tuckStyle?: AnimatedStyle<ViewStyle>
}
