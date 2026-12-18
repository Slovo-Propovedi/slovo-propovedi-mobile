import { Entypo } from '@expo/vector-icons'
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import { ScrollView } from 'react-native-gesture-handler'
import Animated from 'react-native-reanimated'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { useSkeletonPulse } from '../skeleton/useSkeletonPulse'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { FONT_SIZES, INDENTS, RADIUSES } from '../theme/themed'
import { SliderItem } from './slider-item/slider-item'
import {
  SliderItemSize,
  type SliderItemTransform,
  WhereIsSlideTitleLocated,
} from './slider-item/slider-item.types'
import { SLIDER_REST_INSET } from './slider-layout.lib'
import { getItemsByRows } from './slider-skeleton.lib'
import { createSliderStyles } from './slider.styles'

export const SliderSkeleton = ({
  blockColor,
  borderRadius = true,
  itemsCount = 4,
  itemsRows = 1,
  itemsSize = SliderItemSize.Small,
  style,
  titleFontSize = FONT_SIZES.h2,
  transform,
  whereIsSlideTitleLocated = WhereIsSlideTitleLocated.Under,
}: {
  blockColor?: string
  borderRadius?: boolean
  itemsCount?: number
  itemsRows?: number
  itemsSize?: SliderItemSize
  style?: StyleProp<ViewStyle>
  titleFontSize?: number
  transform?: SliderItemTransform
  whereIsSlideTitleLocated?: WhereIsSlideTitleLocated
}) => {
  const { currentTheme } = useTheme()
  const { pulseStyle } = useSkeletonPulse()
  const sliderStyles = createSliderStyles(currentTheme)
  const itemsByRows = getItemsByRows(itemsCount, itemsRows)
  // Decorative rows do not scroll; on TV `ReactHorizontalScrollViewManager`
  // binds native `isFocusable = scrollEnabled`, so disabling scroll clears the
  // ScrollView as a D-pad focus stop while loading.
  const scrollEnabled = !isTVPlatform()

  return (
    <View style={[styles.slider, sliderStyles.stackSpacing, style]}>
      <View testID='title' style={styles.title}>
        <Animated.View
          style={[
            styles.titleBar,
            { backgroundColor: blockColor ?? currentTheme.skeleton, height: titleFontSize },
            pulseStyle,
          ]}
        />
        <Entypo
          name='chevron-right'
          size={titleFontSize}
          color={blockColor ?? currentTheme.skeleton}
        />
      </View>
      <ScrollView
        horizontal
        scrollEnabled={scrollEnabled}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        {itemsByRows.map((count, rowIndex) => (
          <View key={rowIndex} style={styles.row} testID='slider-row'>
            {Array.from({ length: count }).map((_, itemIndex) => (
              <SliderItem.Skeleton
                key={itemIndex}
                size={itemsSize}
                transform={transform}
                blockColor={blockColor}
                borderRadius={borderRadius}
                whereIsSlideTitleLocated={whereIsSlideTitleLocated}
              />
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  contentContainer: {
    flexDirection: 'column-reverse',
    gap: INDENTS.middle,
    paddingLeft: SLIDER_REST_INSET,
    paddingRight: SLIDER_REST_INSET,
  },
  row: {
    flexDirection: 'row',
    gap: INDENTS.middle,
    maxWidth: '100%',
    width: '100%',
  },
  slider: { maxWidth: '100%' },
  title: {
    alignItems: 'center',
    flexDirection: 'row',
    fontWeight: 'bold',
    paddingBottom: INDENTS.middle,
    paddingLeft: SLIDER_REST_INSET,
    paddingTop: INDENTS.lowest,
  },
  titleBar: {
    borderRadius: RADIUSES.low,
    marginRight: 4,
    width: '80%',
  },
})
