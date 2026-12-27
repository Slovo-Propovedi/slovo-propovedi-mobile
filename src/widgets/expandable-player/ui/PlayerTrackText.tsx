import { type ColorValue, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { MovingText, useMarqueeCycle } from 'shared/ui'
import { FONT_SIZES } from 'shared/ui/theme'

/**
 * One reusable title + subtitle block shared by all three player surfaces (mini
 * pill, fullscreen compact row, fullscreen cover view): equal line sizes per
 * player, both lines scrolling together on one marquee clock, and the trailing
 * edge fading to transparency instead of hard-clipping. The title leads the
 * cycle and the subtitle follows it, so a shorter line waits for the longer one
 * and both restart together. Both lines are left-aligned on every surface.
 * @param root0 - Text block props.
 * @param root0.fontSize - Equal base size of both lines in this player.
 * @param root0.lineGap - Vertical gap between the two lines.
 * @param root0.style - Host layout seam (margins/flex) applied to the block.
 * @param root0.subtitle - Second line (reference or playlist context).
 * @param root0.lineTransform - Optional animated transform applied to both scrolling rows.
 * @param root0.subtitleAnimatedStyle - Optional animated style for the subtitle text.
 * @param root0.subtitleColor - Second-line colour.
 * @param root0.title - First line (sermon title).
 * @param root0.titleAnimatedStyle - Optional animated style for the title text.
 * @param root0.titleColor - First-line colour.
 * @param root0.viewportWidth - Optional explicit marquee overflow viewport (layout units).
 */
export const PlayerTrackText = ({
  fontSize = FONT_SIZES.lg,
  lineGap = 2,
  lineTransform,
  style,
  subtitle,
  subtitleAnimatedStyle,
  subtitleColor,
  title,
  titleAnimatedStyle,
  titleColor,
  viewportWidth,
}: {
  fontSize?: number
  lineGap?: number
  lineTransform?: AnimatedStyle<ViewStyle>
  style?: StyleProp<ViewStyle>
  subtitle: string
  subtitleAnimatedStyle?: AnimatedStyle<{ color?: ColorValue }>
  subtitleColor: ColorValue
  title: string
  titleAnimatedStyle?: AnimatedStyle<{ color?: ColorValue }>
  titleColor: ColorValue
  viewportWidth?: SharedValue<number>
}) => {
  const marqueeCycle = useMarqueeCycle()

  return (
    <View style={style}>
      <MovingText
        fadeEdge
        autoStart
        text={title}
        publishCycle={marqueeCycle}
        contentStyle={lineTransform}
        viewportWidth={viewportWidth}
        animatedStyle={titleAnimatedStyle}
        style={[styles.title, { color: titleColor, fontSize }]}
      />
      <MovingText
        fadeEdge
        text={subtitle}
        followCycle={marqueeCycle}
        contentStyle={lineTransform}
        viewportWidth={viewportWidth}
        animatedStyle={subtitleAnimatedStyle}
        style={[styles.subtitle, { color: subtitleColor, fontSize, marginTop: lineGap }]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  // No flex/height/overflow on the block: each host sizes it by content, so the
  // full two-line height renders instead of being clipped to the elastic box.
  subtitle: {
    fontWeight: '400',
  },
  title: {
    fontWeight: '600',
  },
})
