import { Platform, StyleSheet } from 'react-native'
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useDerivedValue,
} from 'react-native-reanimated'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { getGlassBorder, getGlassFill, getGlassWash, GLASS } from 'shared/ui'
import { getGlassCapsuleRadii } from '../../lib/getGlassCapsuleRadii'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'

const AnimatedRect = Animated.createAnimatedComponent(Rect)
const SHEEN_GRADIENT_ID = 'player-flight-glass-sheen'
const NO_FILL = 'none'
const RIM_STROKE_WIDTH = 1

const CapsuleRect = ({
  capsuleRadii,
  fill,
  height,
  stroke,
  strokeWidth,
  width,
}: {
  capsuleRadii: { value: { rx: number; ry: number } }
  fill: string
  height: number
  stroke?: string
  strokeWidth?: number
  width: number
}) => {
  const animatedProps = useAnimatedProps(() => ({
    rx: capsuleRadii.value.rx,
    ry: capsuleRadii.value.ry,
  }))

  return (
    <AnimatedRect
      x={0}
      y={0}
      fill={fill}
      width={width}
      height={height}
      stroke={stroke}
      strokeWidth={strokeWidth}
      animatedProps={animatedProps}
    />
  )
}

/**
 * Flight-only glass silhouette: a plain React Native SVG capsule in the
 * fullscreen box, with per-axis compensated rx/ry animated on the UI thread.
 * The transformed glass layer maps it to the pill/sheet rect in lockstep with
 * the content, so no MaskedView, software layer or CPU blur is involved.
 * @param root0 - Capsule props.
 * @param root0.fullScreenHeight - Fullscreen layout height of the SVG box.
 * @param root0.isLight - Active theme; selects the glass paint and sheen.
 * @param root0.progress - Expand/collapse progress driving the capsule radii.
 * @param root0.screenWidth - Fullscreen layout width of the SVG box.
 */
export const FlightGlassCapsule = ({
  fullScreenHeight,
  isLight,
  progress,
  screenWidth,
}: {
  fullScreenHeight: number
  isLight: boolean
  progress: SharedValue<number>
  screenWidth: number
}) => {
  const channels = useExpandFlightGeometry()
  const capsuleRadii = useDerivedValue(() => getGlassCapsuleRadii(progress.value, channels))
  const fill = getGlassFill(isLight, Platform.OS === 'android' ? GLASS.android.fillAlphaBoost : 0)
  const wash = getGlassWash(isLight)
  const rim = getGlassBorder(isLight)

  return (
    <Svg
      width={screenWidth}
      pointerEvents='none'
      height={fullScreenHeight}
      style={StyleSheet.absoluteFill}
    >
      <Defs>
        <LinearGradient x1='0' x2='0' y1='0' y2='1' id={SHEEN_GRADIENT_ID}>
          <Stop offset='0' stopColor={GLASS.android.sheen.colors[0]} />
          <Stop
            stopColor={GLASS.android.sheen.colors[1]}
            offset={GLASS.android.sheen.heightPercent}
          />
          <Stop offset='1' stopColor={GLASS.android.sheen.colors[1]} />
        </LinearGradient>
      </Defs>
      <CapsuleRect
        fill={fill}
        width={screenWidth}
        height={fullScreenHeight}
        capsuleRadii={capsuleRadii}
      />
      <CapsuleRect
        fill={wash}
        width={screenWidth}
        height={fullScreenHeight}
        capsuleRadii={capsuleRadii}
      />
      {isLight && (
        <CapsuleRect
          width={screenWidth}
          height={fullScreenHeight}
          capsuleRadii={capsuleRadii}
          fill={`url(#${SHEEN_GRADIENT_ID})`}
        />
      )}
      <CapsuleRect
        stroke={rim}
        fill={NO_FILL}
        width={screenWidth}
        height={fullScreenHeight}
        capsuleRadii={capsuleRadii}
        strokeWidth={RIM_STROKE_WIDTH}
      />
    </Svg>
  )
}
