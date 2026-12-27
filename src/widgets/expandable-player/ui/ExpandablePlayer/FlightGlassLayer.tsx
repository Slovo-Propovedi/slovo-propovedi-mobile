import { StyleSheet, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { type ContainerViewProps } from './ContainerViewProps'
import { FlightGlassBackdropClip } from './FlightGlassBackdropClip'
import { FlightGlassCapsule } from './FlightGlassCapsule'
import { PlayerBackdropSurface } from './PlayerBackdropSurface'

/**
 * Transform-driven glass layer used while the sheet is moving. It is laid out
 * once at the fullscreen box and receives the same transform as the content
 * container (same worklet source, keyboard lift included), so the SVG capsule
 * and the blurhash backdrop stay locked to the content rect on every frame.
 * The SVG silhouette crossfades in at flight start and out on settle; the
 * hardware-blur layer is a sibling under it.
 * @param root0 - Flight glass props.
 * @param root0.blurhash - Resolved artwork BlurHash of the current track.
 * @param root0.currentTheme - Active theme colors.
 * @param root0.flightGlassStyle - Animated transform of the flight glass box.
 * @param root0.flightOpacityStyle - Crossfade opacity (0 at rest, 1 in flight).
 * @param root0.fullScreenHeight - Fullscreen layout height of the box.
 * @param root0.isLight - Active theme for the SVG glass paint.
 * @param root0.progress - Expand/collapse progress driving the backdrop crossfade.
 * @param root0.restingTransformStyle - Committed resting transform of the box.
 * @param root0.screenWidth - Live window width of the box.
 * @param root0.styles - Player style sheet.
 */
export const FlightGlassLayer = ({
  blurhash,
  currentTheme,
  flightGlassStyle,
  flightOpacityStyle,
  fullScreenHeight,
  isLight,
  progress,
  restingTransformStyle,
  screenWidth,
  styles,
}: {
  blurhash: null | string | undefined
  currentTheme: ContainerViewProps['currentTheme']
  flightGlassStyle: ContainerViewProps['flightGlassStyle']
  flightOpacityStyle: AnimatedStyle<ViewStyle>
  fullScreenHeight: number
  isLight: boolean
  progress: ContainerViewProps['progress']
  restingTransformStyle: ContainerViewProps['restingTransformStyle']
  screenWidth: number
  styles: ContainerViewProps['styles']
}) => {
  const boxStyle = { height: fullScreenHeight, width: screenWidth }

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
      <FlightGlassBackdropClip
        progress={progress}
        screenWidth={screenWidth}
        fullScreenHeight={fullScreenHeight}
      >
        <PlayerBackdropSurface
          blurhash={blurhash}
          progress={progress}
          fallbackColor={currentTheme.surface}
        />
      </FlightGlassBackdropClip>
    </Animated.View>
  )
}
