import { Text, type TextStyle, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { highlightStyles } from './highlightStyles'
import { styles } from './styles'
import { TabIcon } from './TabIcon'
import { getTabLabel } from './tabLabels'

const AnimatedText = Animated.createAnimatedComponent(Text)

export interface TabButtonContentProps {
  colorStyle: AnimatedStyle<TextStyle>
  iconStyle: AnimatedStyle<ViewStyle>
  isActive: boolean
  isWideLayout: boolean
  isWideSearch: boolean
  isWideTab: boolean
  itemStyle: AnimatedStyle<ViewStyle>
  labelStyle: AnimatedStyle<ViewStyle>
  pulseStyle: AnimatedStyle<ViewStyle>
  routeName: string
}

export const TabButtonContent = ({
  colorStyle,
  iconStyle,
  isActive,
  isWideLayout,
  isWideSearch,
  isWideTab,
  itemStyle,
  labelStyle,
  pulseStyle,
  routeName,
}: TabButtonContentProps) => (
  <Animated.View style={[styles.tabItem, itemStyle, pulseStyle]}>
    {!isWideTab && (
      // Wide has no stacked label to make room for, so the icon keeps an
      // explicit zero lift and stays centred in the slim slot.
      <Animated.View style={isWideLayout ? highlightStyles.wideIconCentered : iconStyle}>
        <TabIcon isActive={isActive} routeName={routeName} colorStyle={colorStyle} />
      </Animated.View>
    )}
    {!isWideSearch && (
      <AnimatedText
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
        style={[isWideTab ? highlightStyles.wideLabel : styles.tabText, colorStyle, labelStyle]}
      >
        {getTabLabel(routeName)}
      </AnimatedText>
    )}
  </Animated.View>
)
