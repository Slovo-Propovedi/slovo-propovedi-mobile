import { type ReactElement } from 'react'
import {
  type GestureResponderEvent,
  Platform,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { FONT_SIZES } from '../theme/themed'
import { useMouseDragScroll } from './lib/useMouseDragScroll'
import { useSliderKeyboardWiring } from './lib/useSliderKeyboardWiring'
import { SliderFlatList } from './slider-flat-list'
import {
  type SliderItemsElement,
  SliderItemSize,
  type SliderItemTransform,
  WhereIsSlideTitleLocated,
} from './slider-item/slider-item.types'
import {
  type SliderItemTextAlign,
  type SliderItemTextBackgroundStyle,
} from './slider-item-text/slider-item-text.types'
import { SliderSkeleton } from './slider-skeleton'
import { SliderTitle } from './slider-title'
import { createSliderStyles as styles } from './slider.styles'

type FontSizes = typeof FONT_SIZES

interface SliderProps<D extends object> {
  borderRadius?: boolean | number
  descriptionBackgroundStyle?: SliderItemTextBackgroundStyle
  /** Android D-pad: explicit render-order index in the listen slider chain. */
  dpadSliderIndex?: number
  isDescriptionTitleOnSlideLarge?: boolean
  /** Web: another surface (the expanded player) owns the arrow keys. */
  isKeyboardNavigationSuspended?: (() => boolean) | boolean
  items: SliderItemsElement<D>[]
  itemsRows?: number
  itemsSize?: SliderItemSize
  onPressItem?: (data: D, event: GestureResponderEvent) => void
  onPressTitle?: (event: GestureResponderEvent) => void
  /** Marks the section title row as part of the page header block (first section only). */
  pageHeaderTitle?: boolean
  /** Wraps the rendered section title (e.g. In an onboarding target); falls back to the bare title. */
  renderTitleWrapper?: (title: ReactElement) => ReactElement
  style?: StyleProp<ViewStyle>
  /** Overrides the themed text color of the title and item captions. */
  textColor?: string
  title?: string
  titleFontSize?: FontSizes[keyof FontSizes]
  titleTextAlign?: SliderItemTextAlign
  transform?: SliderItemTransform
  whereIsSlideTitleLocated?: WhereIsSlideTitleLocated
}

export const Slider = <D extends object>({
  borderRadius,
  descriptionBackgroundStyle,
  dpadSliderIndex,
  isDescriptionTitleOnSlideLarge,
  isKeyboardNavigationSuspended = false,
  items,
  itemsRows = 1,
  itemsSize = SliderItemSize.Small,
  onPressItem,
  onPressTitle,
  pageHeaderTitle = false,
  renderTitleWrapper,
  style,
  textColor,
  title,
  titleFontSize = FONT_SIZES.h2,
  titleTextAlign,
  transform,
  whereIsSlideTitleLocated = WhereIsSlideTitleLocated.Under,
}: SliderProps<D>) => {
  const { currentTheme } = useTheme()
  const sliderStyles = styles(currentTheme)
  const wrapperRef = useMouseDragScroll()
  const { focusHandleRef, handleTitleKeyDown, keyboardNavigation, rootRef } =
    useSliderKeyboardWiring({ isSuspended: isKeyboardNavigationSuspended })

  if (!items?.length) return null

  const titleElement = (
    <SliderTitle
      title={title}
      textColor={textColor}
      onPress={onPressTitle}
      fontSize={titleFontSize}
      dpadSliderIndex={dpadSliderIndex}
      pageHeaderTitle={pageHeaderTitle}
      onKeyDown={Platform.OS === 'web' ? handleTitleKeyDown : undefined}
    />
  )

  return (
    <View
      ref={rootRef}
      testID='slider-root'
      style={[sliderStyles.slider, sliderStyles.stackSpacing, style]}
    >
      <View style={sliderStyles.titleArea}>
        {renderTitleWrapper === undefined ? titleElement : renderTitleWrapper(titleElement)}
      </View>
      <View {...keyboardNavigation} ref={wrapperRef} style={sliderStyles.flexFill}>
        <SliderFlatList
          items={items}
          itemsRows={itemsRows}
          itemsSize={itemsSize}
          transform={transform}
          textColor={textColor}
          onPressItem={onPressItem}
          borderRadius={borderRadius}
          focusHandleRef={focusHandleRef}
          titleTextAlign={titleTextAlign}
          dpadSliderIndex={dpadSliderIndex}
          whereIsSlideTitleLocated={whereIsSlideTitleLocated}
          descriptionBackgroundStyle={descriptionBackgroundStyle}
          isDescriptionTitleOnSlideLarge={isDescriptionTitleOnSlideLarge}
        />
      </View>
    </View>
  )
}

Slider.Skeleton = SliderSkeleton
