import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import { MarqueeTextSkeleton } from '../../marquee-text/skeleton'
import { FONT_SIZES, INDENTS } from '../../theme/themed'

export const SliderItemTextSkeleton = ({
  blockColor,
  fontSize = FONT_SIZES.md,
  style,
  testID,
}: {
  blockColor?: string
  fontSize?: number
  style?: StyleProp<ViewStyle>
  testID?: string
}) => (
  <View testID={testID} style={[styles.component, style]}>
    <MarqueeTextSkeleton fontSize={fontSize} blockColor={blockColor} style={{ width: '100%' }} />
  </View>
)

const styles = StyleSheet.create({
  component: {
    padding: INDENTS.middle,
  },
})
