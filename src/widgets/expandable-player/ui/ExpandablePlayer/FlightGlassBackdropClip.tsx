import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useDerivedValue,
} from 'react-native-reanimated'
import Svg, { ClipPath, Defs, ForeignObject, Rect } from 'react-native-svg'
import { getGlassCapsuleRadii } from '../../lib/getGlassCapsuleRadii'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'

const AnimatedRect = Animated.createAnimatedComponent(Rect)
const GLASS_CLIP_ID = 'player-flight-glass-clip'
const CLIP_URL = `url(#${GLASS_CLIP_ID})`
const NO_FILL = 'none'

/**
 * Clips the flight backdrop (blurhash + scrim) to the SAME animated capsule
 * silhouette as the glass rect: an SVG clipPath whose rect carries the same
 * per-axis compensated rx/ry on the UI thread (useAnimatedProps, capsule
 * cadence). Without it the square-cornered backdrop paints over the rounded
 * capsule once its crossfade rises. No MaskedView involved.
 * @param root0 - Clip props.
 * @param root0.children - Backdrop subtree to clip.
 * @param root0.fullScreenHeight - Fullscreen layout height of the SVG box.
 * @param root0.progress - Expand/collapse progress driving the capsule radii.
 * @param root0.screenWidth - Fullscreen layout width of the SVG box.
 */
export const FlightGlassBackdropClip = ({
  children,
  fullScreenHeight,
  progress,
  screenWidth,
}: {
  children: ReactNode
  fullScreenHeight: number
  progress: SharedValue<number>
  screenWidth: number
}) => {
  const channels = useExpandFlightGeometry()
  const capsuleRadii = useDerivedValue(() => getGlassCapsuleRadii(progress.value, channels))
  const clipProps = useAnimatedProps(() => ({
    rx: capsuleRadii.value.rx,
    ry: capsuleRadii.value.ry,
  }))

  return (
    <Svg
      width={screenWidth}
      pointerEvents='none'
      height={fullScreenHeight}
      style={StyleSheet.absoluteFill}
    >
      <Defs>
        <ClipPath id={GLASS_CLIP_ID}>
          <AnimatedRect
            x={0}
            y={0}
            width={screenWidth}
            height={fullScreenHeight}
            animatedProps={clipProps}
          />
        </ClipPath>
      </Defs>
      <ForeignObject x={0} y={0} width={screenWidth} clipPath={CLIP_URL} height={fullScreenHeight}>
        {children}
      </ForeignObject>
      {/* Android renders a ClipPath's Rect as an undrawn defs child whose mPath
          stays null, so its rx/ry updates early-return in VirtualView.invalidate
          and the SVG never redraws the clip. A transparent RENDERED rect with
          the same animated props owns a path, so every radii update invalidates
          the SvgView and the clip path is rebuilt from the fresh values. */}
      <AnimatedRect
        x={0}
        y={0}
        fill={NO_FILL}
        width={screenWidth}
        height={fullScreenHeight}
        animatedProps={clipProps}
      />
    </Svg>
  )
}
