import { memo } from 'react'
import { type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type MarqueeCycle } from './marquee-text/marquee-cycle'
import { MarqueeText } from './marquee-text/marquee-text'
import { useTheme } from './theme/ThemeContext/useTheme'

const MovingTextComponent = ({
  animatedStyle,
  autoStart,
  contentStyle,
  fadeEdge,
  followCycle,
  publishCycle,
  style,
  testID,
  text,
  viewportWidth,
}: {
  animatedStyle?: AnimatedStyle<TextStyle>
  autoStart?: boolean
  contentStyle?: AnimatedStyle<ViewStyle>
  fadeEdge?: boolean
  followCycle?: MarqueeCycle
  publishCycle?: MarqueeCycle
  style?: StyleProp<TextStyle>
  testID?: string
  text: string
  viewportWidth?: SharedValue<number>
}) => {
  const { currentTheme } = useTheme()

  return (
    <MarqueeText
      text={text}
      testID={testID}
      fadeEdge={fadeEdge}
      autoStart={autoStart}
      followCycle={followCycle}
      contentStyle={contentStyle}
      publishCycle={publishCycle}
      viewportWidth={viewportWidth}
      animatedTextStyle={animatedStyle}
      textStyle={[{ color: currentTheme.text }, style]}
    />
  )
}

// Player call sites pass stable StyleSheet styles; memo keeps audio-position
// ticks (~2/s) from re-running MarqueeText when the title/style are unchanged.
export const MovingText = memo(MovingTextComponent)
MovingText.displayName = 'MovingText'
