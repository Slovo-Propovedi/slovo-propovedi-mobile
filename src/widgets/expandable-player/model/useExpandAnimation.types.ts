import { type SharedValue, type useAnimatedStyle } from 'react-native-reanimated'
import { type getMiniBarStyle } from '../lib/getMiniBarStyle'
import { type getRestingGlassStyle } from '../lib/getRestingGlassStyle'
import { type getRestingTransformStyle } from '../lib/getRestingTransformStyle'
import { type ExpandFlightGeometry } from './expandFlightContext'

export interface UseExpandAnimationResult {
  backdropStyle: ReturnType<typeof useAnimatedStyle>
  containerStyle: ReturnType<typeof useAnimatedStyle>
  /** Shared pre-paint channels every flight layer derives from. */
  flightGeometry: ExpandFlightGeometry
  /** Animated transform style of the SVG flight glass layer. */
  flightGlassStyle: ReturnType<typeof useAnimatedStyle>
  /** Stable reference — forces containerStyle worklet to re-run on the UI thread. */
  forceGeometryReapply: () => void
  /** Full device screen height (web-clamped) the container box is laid out at. */
  fullScreenHeight: number
  fullStyle: ReturnType<typeof useAnimatedStyle>
  miniBarRestingStyle: ReturnType<typeof getMiniBarStyle>
  miniBarStyle: ReturnType<typeof useAnimatedStyle>
  progress: SharedValue<number>
  restingGlassStyle: ReturnType<typeof getRestingGlassStyle>
  restingTransformStyle: ReturnType<typeof getRestingTransformStyle>
  screenHeight: number
  screenWidth: number
  /** Settled expand state (lags `expanded` until the flight completes). */
  settledExpanded: boolean
  /** UI-thread mirror of the settled expand state (never a captured React prop). */
  settledExpandedSv: SharedValue<boolean>
  /** Sheet layers visibility: hidden at the collapsed rest, visible in flight. */
  sheetVisibilityStyle: ReturnType<typeof useAnimatedStyle>
}
