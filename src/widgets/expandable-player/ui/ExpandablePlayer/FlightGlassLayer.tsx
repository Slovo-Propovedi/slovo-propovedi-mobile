import { LinearGradient } from 'expo-linear-gradient'
import { Platform, StyleSheet, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle, useAnimatedStyle } from 'react-native-reanimated'
import { getGlassBorder, getGlassFill, getGlassWash, GLASS } from 'shared/ui'
import { getFlightBackdropOpacity } from '../../lib/getBackdropCrossfadeOpacity'
import { getFlightSheetRect } from '../../lib/getFlightSheetRect'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { expandGestureActiveSv } from '../../model/expandGestureActivity'
import { type ContainerViewProps } from './ContainerViewProps'
import { PlayerBackdropContent } from './PlayerBackdropContent'
import { useBackdropPainted } from './useBackdropPainted'

const SHEEN_COLORS = [
  GLASS.android.sheen.colors[0],
  GLASS.android.sheen.colors[1],
  GLASS.android.sheen.colors[1],
] as const
const SHEEN_LOCATIONS: readonly [number, number, number] = [
  0,
  Number.parseFloat(GLASS.android.sheen.heightPercent) / 100,
  1,
]

/**
 * Native flight surface used while the sheet is moving: one layout+borderRadius
 * animated View (exact circular corners, `borderRadius` on the Android
 * synchronous UI-thread prop path) inside a fullscreen box that no longer
 * redraws an SVG view per frame. It holds the glass tint (fill/wash/sheen/rim,
 * crossfaded by the glass state machine) and the blurhash backdrop (sequenced
 * with the glass handover so collapse never shows a bare translucent capsule).
 * @param root0 - Flight glass props.
 * @param root0.blurhash - Resolved artwork BlurHash of the current track.
 * @param root0.currentTheme - Active theme colors.
 * @param root0.flightOpacityStyle - Crossfade opacity of the flight glass (0 at rest, 1 in flight).
 * @param root0.glassFlightMix - Glass state machine crossfade mix (0 blur, 1 flight).
 * @param root0.isLight - Active theme for the glass paint.
 * @param root0.progress - Expand/collapse progress driving the sheet geometry and backdrop.
 * @param root0.settledExpandedSv - UI-thread mirror of the settled expand state.
 * @param root0.styles - Player style sheet.
 */
export const FlightGlassLayer = ({
  blurhash,
  currentTheme,
  flightOpacityStyle,
  glassFlightMix,
  isLight,
  progress,
  settledExpandedSv,
  styles,
}: {
  blurhash: null | string | undefined
  currentTheme: ContainerViewProps['currentTheme']
  flightOpacityStyle: AnimatedStyle<ViewStyle>
  glassFlightMix: ContainerViewProps['progress']
  isLight: boolean
  progress: ContainerViewProps['progress']
  settledExpandedSv: ContainerViewProps['settledExpandedSv']
  styles: ContainerViewProps['styles']
}) => {
  const channels = useExpandFlightGeometry()
  const { isPainted, markPainted } = useBackdropPainted(blurhash)
  const sheetStyle = useAnimatedStyle(() => {
    const rect = getFlightSheetRect(progress.value, channels)

    return {
      borderRadius: rect.borderRadius,
      height: rect.height,
      left: rect.left,
      top: rect.top,
      width: rect.width,
    }
  })
  const rimStyle = useAnimatedStyle(() => ({
    borderRadius: getFlightSheetRect(progress.value, channels).borderRadius,
  }))
  const backdropOpacityStyle = useAnimatedStyle(() => ({
    opacity: isPainted
      ? getFlightBackdropOpacity(
          progress.value,
          glassFlightMix.value,
          settledExpandedSv.value,
          expandGestureActiveSv.value,
        )
      : 0,
  }))
  const fill = getGlassFill(isLight, Platform.OS === 'android' ? GLASS.android.fillAlphaBoost : 0)
  const wash = getGlassWash(isLight)
  const rim = getGlassBorder(isLight)

  return (
    <Animated.View
      pointerEvents='none'
      testID='flight-glass'
      style={[styles.flightGlassLayer, sheetStyle]}
    >
      <Animated.View pointerEvents='none' style={[StyleSheet.absoluteFill, flightOpacityStyle]}>
        <Animated.View style={[StyleSheet.absoluteFill, rimStyle, { backgroundColor: fill }]}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: wash }]} />
          {isLight && (
            <LinearGradient
              pointerEvents='none'
              colors={SHEEN_COLORS}
              locations={SHEEN_LOCATIONS}
              style={StyleSheet.absoluteFill}
            />
          )}
          <Animated.View
            pointerEvents='none'
            style={[StyleSheet.absoluteFill, rimStyle, styles.flightGlassRim, { borderColor: rim }]}
          />
        </Animated.View>
      </Animated.View>
      <Animated.View
        pointerEvents='none'
        testID='flight-backdrop'
        style={[StyleSheet.absoluteFill, backdropOpacityStyle]}
      >
        <PlayerBackdropContent
          blurhash={blurhash}
          isPainted={isPainted}
          onPainted={markPainted}
          fallbackColor={currentTheme.surface}
        />
      </Animated.View>
    </Animated.View>
  )
}
