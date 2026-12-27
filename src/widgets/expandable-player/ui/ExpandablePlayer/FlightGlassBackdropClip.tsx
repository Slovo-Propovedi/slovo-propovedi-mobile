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
// A single rounded rect clips identically under both fill rules, so the rule is
// picked for the Android renderer: its EVENODD branch returns the ClipPath's
// cached group path (ClipPathView.mPath, built on the first draw from an
// undrawn defs child whose own invalidate() early-returns, so it never clears);
// the NONZERO branch rebuilds the path from the child rect's current rx/ry.
const CLIP_RULE = 'nonzero'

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
      <ForeignObject
        x={0}
        y={0}
        width={screenWidth}
        clipPath={CLIP_URL}
        clipRule={CLIP_RULE}
        height={fullScreenHeight}
      >
        {children}
      </ForeignObject>
    </Svg>
  )
}
