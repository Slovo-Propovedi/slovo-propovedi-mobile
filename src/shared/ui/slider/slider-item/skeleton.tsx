import { StyleSheet, TouchableOpacity, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSkeletonPulse } from '../../skeleton/useSkeletonPulse'
import { useTheme } from '../../theme/ThemeContext/useTheme'
import { FONT_SIZES, INDENTS, RADIUSES } from '../../theme/themed'
import { useSliderLayoutBase } from '../lib/useSliderLayoutBase'
import { SliderItemText } from '../slider-item-text/slider-item-text'
import { getSliderCardLayout, getSliderLayoutViewport } from '../slider-layout.lib'
import { getSliderItemImageHeight } from './slider-item.lib'
import {
  SliderItemSize,
  type SliderItemTransform,
  WhereIsSlideTitleLocated,
} from './slider-item.types'

export const SliderItemSkeleton = ({
  blockColor,
  borderRadius,
  size = SliderItemSize.Small,
  testID = 'slider-item',
  transform,
  whereIsSlideTitleLocated = WhereIsSlideTitleLocated.Under,
}: {
  blockColor?: string
  borderRadius?: boolean
  size?: SliderItemSize
  testID?: string
  transform?: SliderItemTransform
  whereIsSlideTitleLocated?: WhereIsSlideTitleLocated
}) => {
  const { currentTheme } = useTheme()
  const { pulseStyle } = useSkeletonPulse()
  const baseWidth = useSliderLayoutBase()

  const itemWidth = getSliderCardLayout(size, getSliderLayoutViewport(baseWidth)).cardWidth
  const radius = (borderRadius ?? true) ? RADIUSES.slider : 0
  const imageHeight = getSliderItemImageHeight(itemWidth, transform)

  const isTitleOnCard =
    whereIsSlideTitleLocated === WhereIsSlideTitleLocated.On ||
    whereIsSlideTitleLocated === WhereIsSlideTitleLocated.Both

  const isTitleUnderCard = whereIsSlideTitleLocated === WhereIsSlideTitleLocated.Under

  return (
    // react-native-tvos derives native focusability from `focusable !== false &&
    // isTVSelectable !== false`; the placeholder tile has no action, so keep it
    // out of the D-pad focus order (decorative skeleton, web unaffected).
    <TouchableOpacity testID={testID} focusable={false} activeOpacity={0.8}>
      <View style={[styles.component, { borderRadius: radius, width: itemWidth }]}>
        <Animated.View
          style={[
            styles.image,
            {
              backgroundColor: blockColor ?? currentTheme.skeleton,
              borderRadius: radius,
              height: imageHeight,
            },
            pulseStyle,
          ]}
        >
          {isTitleOnCard && (
            <SliderItemText.Skeleton blockColor={blockColor} style={styles.titleOnCard} />
          )}
        </Animated.View>
        {isTitleUnderCard && (
          <SliderItemText.Skeleton
            blockColor={blockColor}
            fontSize={FONT_SIZES.md}
            style={styles.titleUnderCard}
          />
        )}
      </View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  component: {
    minHeight: 50,
    minWidth: 50,
  },
  image: {
    justifyContent: 'flex-end',
    width: '100%',
  },
  titleOnCard: {
    marginBottom: INDENTS.low,
    marginTop: 'auto',
  },
  titleUnderCard: {
    marginTop: INDENTS.low,
    paddingHorizontal: 0,
  },
})
