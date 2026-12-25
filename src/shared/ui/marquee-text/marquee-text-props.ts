import { type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type MarqueeCycle } from './marquee-cycle'

export interface MarqueeTextProps {
  /** Animated style applied to the visible text copies (e.g. Flight colour). */
  animatedTextStyle?: AnimatedStyle<TextStyle>
  /** Arms the loop immediately on overflow (player titles); others stay drag-gated. */
  autoStart?: boolean
  /** Transform applied inside the clip box to the scrolling row only. */
  contentStyle?: AnimatedStyle<ViewStyle>
  /** Fades the trailing clip edge while the text overflows (no solid background needed). */
  fadeEdge?: boolean
  /** When set, this row rides the leader's published phase while it overflows, and scrolls on its own clock while the leader fits. */
  followCycle?: MarqueeCycle
  /** When set, this row publishes its own cycle for followers. */
  publishCycle?: MarqueeCycle
  style?: StyleProp<ViewStyle>
  testID?: string
  text: string
  textStyle?: StyleProp<TextStyle>
  /** Explicit overflow viewport in layout units (overrides the measured box). */
  viewportWidth?: SharedValue<number>
}
