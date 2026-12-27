import { type StyleProp, Text, type TextStyle, View, type ViewStyle } from 'react-native'
import Animated, {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated'
import { WEB_TEXT_STYLE } from './marquee-styles'
import { REPEAT_SPACER } from './marquee-utils'

const AnimatedText = Animated.createAnimatedComponent(Text)

interface MarqueeTextRowProps {
  animatedStyle: AnimatedStyle<ViewStyle>
  animatedTextStyle?: AnimatedStyle<TextStyle>
  isWeb: boolean
  needsMarquee: SharedValue<boolean>
  needsRepeat: boolean
  text: string
  textStyle: StyleProp<TextStyle>
}

// The scrolling row: one visible copy plus, while overflowing, a spacer and a
// duplicate that slides in exactly as the first copy leaves the clip box.
export const MarqueeTextRow = ({
  animatedStyle,
  animatedTextStyle,
  isWeb,
  needsMarquee,
  needsRepeat,
  text,
  textStyle,
}: MarqueeTextRowProps) => {
  const baseTextStyle: StyleProp<TextStyle> = isWeb ? [textStyle, WEB_TEXT_STYLE] : textStyle
  const visibleTextStyle = animatedTextStyle
    ? ([baseTextStyle, animatedTextStyle] as StyleProp<TextStyle>)
    : baseTextStyle

  // `needsRepeat` is JS state and can lag the UI-thread width animation, so the
  // duplicate is gated by the geometric flag the UI thread already has: it may
  // stay mounted for a frame or two, but it is never visible once the text fits.
  const repeatVisibilityStyle = useAnimatedStyle(() => ({
    opacity: needsMarquee.value ? 1 : 0,
  }))

  return (
    <Animated.View
      renderToHardwareTextureAndroid
      style={[animatedStyle, { alignSelf: 'flex-start', flexDirection: 'row' }]}
    >
      <AnimatedText
        ellipsizeMode='clip'
        style={visibleTextStyle}
        numberOfLines={isWeb ? undefined : 1}
      >
        {text}
      </AnimatedText>
      {needsRepeat && (
        <Animated.View style={[repeatVisibilityStyle, { flexDirection: 'row' }]}>
          <View style={{ width: REPEAT_SPACER }} />
          <AnimatedText
            ellipsizeMode='clip'
            style={visibleTextStyle}
            numberOfLines={isWeb ? undefined : 1}
          >
            {text}
          </AnimatedText>
        </Animated.View>
      )}
    </Animated.View>
  )
}
