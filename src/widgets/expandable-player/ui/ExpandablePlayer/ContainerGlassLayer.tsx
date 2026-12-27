import { useLayoutEffect } from 'react'
import { View } from 'react-native'
import { useSharedValue } from 'react-native-reanimated'
import { useTheme } from 'shared/ui/theme'
import { resolveArtworkBlurhash } from '../../lib/resolveArtworkBlurhash'
import { useGlassFlightOpacity } from '../../model/useGlassFlightOpacity'
import { usePrecommittedGlassLayout } from '../../model/usePrecommittedGlassLayout'
import { BlurGlassLayer } from './BlurGlassLayer'
import { type ContainerViewProps } from './ContainerViewProps'
import { FlightGlassLayer } from './FlightGlassLayer'

/**
 * The player's glass slot. Two sibling representations alternate by the flight
 * state machine: the hardware-blur glass (shared `GlassSurface`) at settled
 * rest, and the SVG-capsule flight glass on the transform fast path while the
 * sheet moves. The slot itself never animates geometry.
 * @param root0 - Container glass props.
 * @param root0.audio - Current track audio.
 * @param root0.collapsedGlassStyle - Collapsed-resting layout of the blur glass.
 * @param root0.currentTheme - Active theme colors.
 * @param root0.expanded - Live expand atom (flight destination).
 * @param root0.expandedGlassStyle - Expanded-resting layout of the blur glass.
 * @param root0.flightGlassStyle - Animated transform of the flight glass box.
 * @param root0.fullScreenHeight - Fullscreen layout height of the flight box.
 * @param root0.isExpandedSettled - Settled expand state committed by React.
 * @param root0.playlist - Current playlist, if any.
 * @param root0.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param root0.restingTransformStyle - Committed resting transform of the flight box.
 * @param root0.screenWidth - Live window width of the flight box.
 * @param root0.settledExpandedSv - UI-thread mirror of the settled expand state.
 * @param root0.style - Non-geometric consumer style.
 * @param root0.styles - Player style sheet.
 * @param root0.tabBarHeight - Measured height of the floating tab row.
 */
export const ContainerGlassLayer = ({
  audio,
  collapsedGlassStyle,
  currentTheme,
  expanded,
  expandedGlassStyle,
  flightGlassStyle,
  fullScreenHeight,
  isExpandedSettled = false,
  playlist,
  progress,
  restingTransformStyle,
  screenWidth,
  settledExpandedSv,
  style,
  styles,
  tabBarHeight,
}: ContainerViewProps) => {
  const { isLight } = useTheme()
  // Mirror the committed blur-glass resting layout on the UI thread: flipping
  // this SV is the glass crossfade handover gate. The layout is pre-committed
  // while the blur is hidden (or at a rest endpoint), so the handover never
  // waits for the heavy settled-state React commit.
  const restCommittedExpandedSv = useSharedValue(isExpandedSettled)
  const { blurOpacityStyle, flightOpacityStyle, glassFlightMix } = useGlassFlightOpacity(
    progress,
    settledExpandedSv,
    restCommittedExpandedSv,
  )
  const layoutExpanded = usePrecommittedGlassLayout(
    expanded,
    isExpandedSettled,
    progress,
    glassFlightMix,
  )
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: committed resting-layout mirror
    restCommittedExpandedSv.value = layoutExpanded
  }, [layoutExpanded, restCommittedExpandedSv])
  const restingGlassStyle = layoutExpanded ? expandedGlassStyle : collapsedGlassStyle
  const blurhash = resolveArtworkBlurhash(audio, playlist)

  return (
    <View pointerEvents='none' style={[styles.glassLayer, style]}>
      <BlurGlassLayer
        styles={styles}
        isLight={isLight}
        progress={progress}
        tabBarHeight={tabBarHeight}
        blurOpacityStyle={blurOpacityStyle}
        restingGlassStyle={restingGlassStyle}
      />
      <FlightGlassLayer
        styles={styles}
        isLight={isLight}
        blurhash={blurhash}
        progress={progress}
        screenWidth={screenWidth}
        currentTheme={currentTheme}
        glassFlightMix={glassFlightMix}
        flightGlassStyle={flightGlassStyle}
        fullScreenHeight={fullScreenHeight}
        settledExpandedSv={settledExpandedSv}
        flightOpacityStyle={flightOpacityStyle}
        restingTransformStyle={restingTransformStyle}
      />
    </View>
  )
}
