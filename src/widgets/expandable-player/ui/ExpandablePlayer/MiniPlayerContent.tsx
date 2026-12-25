import { Ionicons } from '@expo/vector-icons'
import { StyleSheet } from 'react-native'
import Animated, { type SharedValue } from 'react-native-reanimated'
import { OnboardingTarget } from 'features/onboarding'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useNonTouchPlatform } from 'shared/lib/tv'
import { IconButton } from 'shared/ui/icon-button'
import { type ThemeColors } from 'shared/ui/theme'
import { usePlayerFocusTarget } from '../../lib/usePlayerFocusTarget'
import { MiniDownloadProgress } from './MiniDownloadProgress'
import { MINI_PILL_FOCUS_SLOTS, useMiniPillFocusTarget } from './miniPillFocusContext'
import { MiniPlayerTrackInfo } from './MiniPlayerTrackInfo'
import { MiniPlayerTransport } from './MiniPlayerTransport'
import { MiniPlayerWideRow } from './MiniPlayerWideRow'
import { type createMiniStyles, MINI_PLAY_HIT_SLOP } from './miniStyles'
import { useMiniPillContentStyle } from './useMiniPillContentStyle'

/**
 * Inner content of the mini pill: the wide toolbar or the compact row, with
 * the thin download strip below both. Kept apart from `MiniPlayer` so its host
 * and focus-gate wiring fits the file budget.
 * @param root0 - Pill content props.
 * @param root0.audio - Current track audio.
 * @param root0.currentTheme - Active theme colors.
 * @param root0.isWideLayout - Whether the wide toolbar layout is active.
 * @param root0.miniStyles - Pill styles built for the active theme.
 * @param root0.onExpand - Compact-pill expand handler (non-touch platforms).
 * @param root0.onPlayPause - Play/pause toggle handler.
 * @param root0.playing - Whether playback is active.
 * @param root0.playlist - Current playlist, if any.
 * @param root0.progress - Expand/collapse progress driving the early pill-content fade.
 * @param root0.tabBarHeight - Measured height of the floating tab row.
 * @param root0.showSpinner - Whether the transport shows the buffering spinner.
 */
export const MiniPlayerContent = ({
  audio,
  currentTheme,
  isWideLayout,
  miniStyles,
  onExpand,
  onPlayPause,
  playing,
  playlist,
  progress,
  showSpinner,
  tabBarHeight,
}: {
  audio: AudioPlayerData
  currentTheme: ThemeColors
  isWideLayout: boolean
  miniStyles: ReturnType<typeof createMiniStyles>
  onExpand?: () => void
  onPlayPause: () => Promise<void>
  playing: boolean
  playlist: null | PlaylistData
  progress: SharedValue<number>
  showSpinner: boolean
  tabBarHeight: number
}) => {
  const expandFocus = useMiniPillFocusTarget(MINI_PILL_FOCUS_SLOTS.compactExpand)
  const { ref: expandRef, ...expandFocusProps } = expandFocus ?? {}
  const expandTargetRef = usePlayerFocusTarget('expand', expandRef)
  const isNonTouch = useNonTouchPlatform()
  const contentStyle = useMiniPillContentStyle(progress, tabBarHeight)

  return (
    <Animated.View style={[styles.content, contentStyle]}>
      {isWideLayout ? (
        <MiniPlayerWideRow audio={audio} playlist={playlist} miniStyles={miniStyles} />
      ) : (
        <>
          <MiniPlayerTrackInfo
            audio={audio}
            playlist={playlist}
            miniStyles={miniStyles}
            textColor={currentTheme.text}
          />
          <MiniPlayerTransport
            playing={playing}
            miniStyles={miniStyles}
            onPlayPause={onPlayPause}
            showSpinner={showSpinner}
            currentTheme={currentTheme}
          />
          {isNonTouch && onExpand !== undefined && (
            <OnboardingTarget id='player.mini-expand'>
              <IconButton
                ref={expandTargetRef}
                {...expandFocusProps}
                onPress={onExpand}
                hitSlop={MINI_PLAY_HIT_SLOP}
                style={miniStyles.miniExpandButton}
                accessibilityLabel='Развернуть плеер'
                Icon={<Ionicons size={20} name='chevron-up' style={{ color: currentTheme.text }} />}
              />
            </OnboardingTarget>
          )}
        </>
      )}
      <MiniDownloadProgress miniStyles={miniStyles} audioUrl={audio.audioUrl} />
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
  },
})
