import { useAtom } from '@reatom/npm-react'
import { type ViewStyle } from 'react-native'
import { type GestureType } from 'react-native-gesture-handler'
import Animated, {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated'
import { useOnboardingTargetRef } from 'features/onboarding'
import { isSearchChromeRetractAtom } from 'features/sermon-search/@x/barMorph'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useIsWideLayout, useKeyboardLiftStyle } from 'shared/ui/layout'
import { type ThemeColors } from 'shared/ui/theme'
import { miniLayerStyle } from './commonStyles'
import { MiniPlayer } from './MiniPlayer'
import { createMiniStyles } from './miniStyles'
import { useMiniPillTuck } from './useMiniPillTuck'

/**
 * The collapsed mini-player layer, split out of ExpandablePlayer so the
 * container file stays within the line budget.
 * @param root0 - Mini-player inputs forwarded to MiniPlayer.
 * @param root0.audio - Current track audio.
 * @param root0.barCollapsed - Whether the bar (and pill) rests in the collapsed row.
 * @param root0.currentTheme - Active theme colors.
 * @param root0.isBuffering - Whether playback is buffering (shows the spinner).
 * @param root0.isExpanded - Whether the fullscreen sheet covers the pill.
 * @param root0.isLight - Active theme flag for the shared glass layers.
 * @param root0.miniBarRestingStyle - React-committed resting pill geometry for the current bar state.
 * @param root0.miniBarStyle - Animated pill geometry during the bar morph.
 * @param root0.miniPan - Pan gesture that expands the player.
 * @param root0.miniStyle - Animated opacity style.
 * @param root0.onPlayPause - Play/pause toggle handler.
 * @param root0.onPress - Tap handler that expands the player.
 * @param root0.playing - Whether playback is active.
 * @param root0.playlist - Current playlist, if any.
 * @param root0.progress - Expand/collapse progress driving the early pill-content fade.
 * @param root0.tabBarHeight - Measured height of the floating tab row.
 */
export const CollapsedMiniPlayer = ({
  audio,
  barCollapsed,
  currentTheme,
  isBuffering,
  isExpanded,
  isLight,
  miniBarRestingStyle,
  miniBarStyle,
  miniPan,
  miniStyle,
  onPlayPause,
  onPress,
  playing,
  playlist,
  progress,
  tabBarHeight,
}: {
  audio: AudioPlayerData
  barCollapsed: boolean
  currentTheme: ThemeColors
  isBuffering: boolean
  isExpanded: boolean
  isLight: boolean
  miniBarRestingStyle: ViewStyle
  miniBarStyle: AnimatedStyle<ViewStyle>
  miniPan: GestureType
  miniStyle: AnimatedStyle<ViewStyle>
  onPlayPause: () => Promise<void>
  onPress: () => void
  playing: boolean
  playlist: null | PlaylistData
  /** Expand/collapse progress driving the early pill-content fade. */
  progress: SharedValue<number>
  tabBarHeight: number
}) => {
  const miniTargetRef = useOnboardingTargetRef('player.mini')
  const isWideLayout = useIsWideLayout()
  const miniStyles = createMiniStyles(currentTheme, isWideLayout)
  const keyboardLiftStyle = useKeyboardLiftStyle()
  const [isHidden] = useAtom(isSearchChromeRetractAtom)
  const { focusSettled, isMounted, pillOpacity, tuckStyle } = useMiniPillTuck(
    isHidden,
    tabBarHeight,
  )
  const fadeStyle = useAnimatedStyle(() => ({ opacity: pillOpacity.value }))

  // `settled` holds the last LANDED driver value, so it stays `true` through
  // the un-tuck flight: the pill reappears for the rise but cannot catch the ✕
  // click that closed search. It flips back only when the morph lands.
  const acceptsPointer = !isHidden && !isExpanded && !focusSettled
  const isHiddenFromA11y = isHidden || isExpanded

  // Once the tuck lands the pill leaves the tree entirely: the ✕ closing search
  // is centred exactly on the hidden play/pause button.
  if (!isMounted) return null

  return (
    <Animated.View
      aria-hidden={isHiddenFromA11y}
      accessibilityElementsHidden={isHiddenFromA11y}
      pointerEvents={acceptsPointer ? 'box-none' : 'none'}
      style={[miniLayerStyle, keyboardLiftStyle, fadeStyle]}
      importantForAccessibility={isHiddenFromA11y ? 'no-hide-descendants' : 'yes'}
    >
      <MiniPlayer
        audio={audio}
        playing={playing}
        miniPan={miniPan}
        onPress={onPress}
        isLight={isLight}
        isTucked={isHidden}
        ref={miniTargetRef}
        playlist={playlist}
        progress={progress}
        miniStyle={miniStyle}
        tuckStyle={tuckStyle}
        isCovered={isExpanded}
        miniStyles={miniStyles}
        onPlayPause={onPlayPause}
        showSpinner={isBuffering}
        barCollapsed={barCollapsed}
        miniBarStyle={miniBarStyle}
        currentTheme={currentTheme}
        tabBarHeight={tabBarHeight}
        miniBarRestingStyle={miniBarRestingStyle}
      />
    </Animated.View>
  )
}
