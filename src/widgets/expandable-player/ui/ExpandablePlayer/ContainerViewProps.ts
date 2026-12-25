import { type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native'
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
  /** Blurhash backdrop opacity across the whole flight (0 → 1). */
  backdropCrossfadeStyle: AnimatedStyle<ViewStyle>
  closeFullscreen: () => void
  containerStyle: AnimatedStyle<ViewStyle>
  currentTheme: ThemeColors
  expanded: boolean
  fullStyle: AnimatedStyle<ViewStyle>
  /** Settled expand state: false while the expand/collapse flight is staged. */
  isExpandedSettled?: boolean
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onLayout: (event: LayoutChangeEvent) => void
  /** Clears the drag pre-mount once expanded or AppState absorbs the mount. */
  onPreMountConsumed?: () => void
  panGesture: GestureType
  playlist: null | PlaylistData
  /** A mini drag revealed the content ahead of the `expanded` atom flip. */
  preMounted?: boolean
  /** Expand/collapse progress driving the staged group hiding. */
  progress: SharedValue<number>
  restingContainerStyle: ViewStyle
  /** Sheet layers visibility: hidden at the collapsed rest, visible in flight. */
  sheetVisibilityStyle: AnimatedStyle<ViewStyle>
  style?: StyleProp<NonGeometricStyle>
  styles: ReturnType<typeof createStyles>
  /** Measured height of the floating tab row (mini-pill flight geometry). */
  tabBarHeight: number
}

/** Consumer style must not carry geometry keys — enforced by compiler (Issue #63 invariant). */
export type NonGeometricStyle = Omit<ViewStyle, 'bottom' | 'height' | 'left' | 'top' | 'width'>
