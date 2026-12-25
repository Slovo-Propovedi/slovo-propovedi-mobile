import { type ViewStyle } from 'react-native'
import { type GestureType } from 'react-native-gesture-handler'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { type ThemeColors } from 'shared/ui/theme'
import { type createMiniStyles } from './miniStyles'

export interface MiniPlayerProps {
  audio: AudioPlayerData
  /** Bar state the pill rests in: collapsed mirrors the artwork inset on both sides. */
  barCollapsed: boolean
  currentTheme: ThemeColors
  /** Fullscreen sheet covers the pill: keep its controls inert and unannounced. */
  isCovered?: boolean
  // Theme flag for the shared glass layers; the pill frosts like the tab island.
  isLight: boolean
  /** Tucked under the focused search row: any own shadow would bleed around it. */
  isTucked?: boolean
  miniBarRestingStyle: ViewStyle
  miniBarStyle: AnimatedStyle<ViewStyle>
  miniPan: GestureType
  miniStyle: AnimatedStyle<ViewStyle>
  miniStyles: ReturnType<typeof createMiniStyles>
  onPlayPause: () => Promise<void>
  onPress: () => void
  playing: boolean
  playlist: null | PlaylistData
  /** Expand/collapse progress driving the early pill-content fade. */
  progress: SharedValue<number>
  showSpinner: boolean
  /** Measured height of the floating tab row (mini-pill flight geometry). */
  tabBarHeight: number
  /** Slide-down offset that tucks the pill under the focused search row. */
  tuckStyle?: AnimatedStyle<ViewStyle>
}
