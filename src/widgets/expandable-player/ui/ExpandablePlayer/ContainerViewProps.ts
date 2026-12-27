import { type StyleProp, type ViewStyle } from 'react-native'
import { type GestureType } from 'react-native-gesture-handler'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { type ThemeColors } from 'shared/ui/theme'
import { type createStyles } from './styles'

/**
 * Props of the player container layer. Lives in its own module so ContainerView.tsx
 * stays within the 130-line cap without dropping its logical blank lines.
 */
export interface ContainerViewProps {
  audio: AudioPlayerData
  closeFullscreen: () => void
  /** Collapsed-resting layout of the blur glass (pill rect). */
  collapsedGlassStyle: ViewStyle
  containerStyle: AnimatedStyle<ViewStyle>
  currentTheme: ThemeColors
  expanded: boolean
  /** Expanded-resting layout of the blur glass (fullscreen fill). */
  expandedGlassStyle: ViewStyle
  /** Animated transform style of the SVG flight glass layer. */
  flightGlassStyle: AnimatedStyle<ViewStyle>
  /** Fullscreen layout height the container and glass box are laid out at. */
  fullScreenHeight: number
  fullStyle: AnimatedStyle<ViewStyle>
  /**
   * Settled expand state: false while the expand/collapse flight is staged.
   * Defaults to false — the player's only cold-start state is the collapsed rest.
   */
  isExpandedSettled?: boolean
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  panGesture: GestureType
  playlist: null | PlaylistData
  /** Expand/collapse progress driving the staged group hiding. */
  progress: SharedValue<number>
  restingTransformStyle: ViewStyle
  /** Live window width the container and glass box are laid out at. */
  screenWidth: number
  /** UI-thread mirror of the settled expand state for the glass state machine. */
  settledExpandedSv: SharedValue<boolean>
  /** Sheet layers visibility: hidden at the collapsed rest, visible in flight. */
  sheetVisibilityStyle: AnimatedStyle<ViewStyle>
  style?: StyleProp<NonGeometricStyle>
  styles: ReturnType<typeof createStyles>
  /** Measured height of the floating tab row (mini-pill flight geometry). */
  tabBarHeight: number
}

/** Consumer style must not carry geometry keys — enforced by compiler (Issue #63 invariant). */
export type NonGeometricStyle = Omit<
  ViewStyle,
  'bottom' | 'height' | 'left' | 'top' | 'transform' | 'transformOrigin' | 'width'
>
