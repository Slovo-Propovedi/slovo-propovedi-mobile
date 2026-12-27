import { StyleSheet, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle, useAnimatedStyle } from 'react-native-reanimated'
import { getFlightBackdropOpacity } from '../../lib/getBackdropCrossfadeOpacity'
import { expandGestureActiveSv } from '../../model/expandGestureActivity'
import { type ContainerViewProps } from './ContainerViewProps'
import { FlightGlassBackdropClip } from './FlightGlassBackdropClip'
import { FlightGlassCapsule } from './FlightGlassCapsule'
import { PlayerBackdropContent } from './PlayerBackdropContent'
import { useBackdropPainted } from './useBackdropPainted'

/**
 * Transform-driven glass layer used while the sheet is moving. It is laid out
 * once at the fullscreen box and receives the same transform as the content
 * container (same worklet source, keyboard lift included), so the SVG capsule
 * and the blurhash backdrop stay locked to the content rect on every frame.
 * The SVG silhouette crossfades in at flight start and out on settle; the
 * hardware-blur layer is a sibling under it. The backdrop's opacity lives on
 * the wrapper OUTSIDE the SVG clip (native ForeignObject draws child views
 * through View.draw, dropping their alpha) and is sequenced with the glass
 * handover so collapse never shows a bare translucent capsule.
 * @param root0 - Flight glass props.
 * @param root0.blurhash - Resolved artwork BlurHash of the current track.
 * @param root0.currentTheme - Active theme colors.
 * @param root0.flightGlassStyle - Animated transform of the flight glass box.
 * @param root0.flightOpacityStyle - Crossfade opacity of the SVG capsule (0 at rest, 1 in flight).
 * @param root0.fullScreenHeight - Fullscreen layout height of the box.
 * @param root0.glassFlightMix - Glass state machine crossfade mix (0 blur, 1 SVG).
 * @param root0.isLight - Active theme for the SVG glass paint.
 * @param root0.progress - Expand/collapse progress driving the backdrop crossfade.
 * @param root0.restCommittedExpandedSv - UI-thread mirror of the committed resting layout.
 * @param root0.restingTransformStyle - Committed resting transform of the box.
 * @param root0.screenWidth - Live window width of the box.
 * @param root0.settledExpandedSv - UI-thread mirror of the settled expand state.
 * @param root0.styles - Player style sheet.
 */
export const FlightGlassLayer = ({
  blurhash,
  currentTheme,
  flightGlassStyle,
  flightOpacityStyle,
  fullScreenHeight,
  glassFlightMix,
  isLight,
  progress,
  restCommittedExpandedSv,
  restingTransformStyle,
  screenWidth,
  settledExpandedSv,
  styles,
}: {
  blurhash: null | string | undefined
  currentTheme: ContainerViewProps['currentTheme']
  flightGlassStyle: ContainerViewProps['flightGlassStyle']
  flightOpacityStyle: AnimatedStyle<ViewStyle>
  fullScreenHeight: number
  glassFlightMix: ContainerViewProps['progress']
  isLight: boolean
  progress: ContainerViewProps['progress']
  restCommittedExpandedSv: ContainerViewProps['settledExpandedSv']
  restingTransformStyle: ContainerViewProps['restingTransformStyle']
  screenWidth: number
  settledExpandedSv: ContainerViewProps['settledExpandedSv']
  styles: ContainerViewProps['styles']
}) => {
  const { isPainted, markPainted } = useBackdropPainted(blurhash)
  const boxStyle = { height: fullScreenHeight, width: screenWidth }
  const backdropOpacityStyle = useAnimatedStyle(() => ({
    opacity: isPainted
      ? getFlightBackdropOpacity(
          progress.value,
          glassFlightMix.value,
          settledExpandedSv.value || restCommittedExpandedSv.value,
          expandGestureActiveSv.value,
        )
      : 0,
  }))

  return (
    <Animated.View
      pointerEvents='none'
      style={[styles.flightGlassLayer, boxStyle, flightGlassStyle, restingTransformStyle]}
    >
      <Animated.View pointerEvents='none' style={[StyleSheet.absoluteFill, flightOpacityStyle]}>
        <FlightGlassCapsule
          isLight={isLight}
          progress={progress}
          screenWidth={screenWidth}
          key={isLight ? 'light' : 'dark'}
          fullScreenHeight={fullScreenHeight}
        />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, backdropOpacityStyle]}>
        <FlightGlassBackdropClip
          progress={progress}
          screenWidth={screenWidth}
          fullScreenHeight={fullScreenHeight}
        >
          <PlayerBackdropContent
            blurhash={blurhash}
            isPainted={isPainted}
            onPainted={markPainted}
            fallbackColor={currentTheme.surface}
          />
        </FlightGlassBackdropClip>
      </Animated.View>
    </Animated.View>
  )
}
