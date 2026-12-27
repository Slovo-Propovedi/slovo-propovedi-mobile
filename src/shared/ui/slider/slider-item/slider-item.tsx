import { Platform, View } from 'react-native'
import { ListRowItem } from '../../list-focus-container/ListRowItem'
import { RADIUSES } from '../../theme/themed'
import { TouchableButton } from '../../touchable-button/TouchableButton'
import { useSliderLayoutBase } from '../lib/useSliderLayoutBase'
import { SliderFocusRing } from '../slider-focus-ring'
import { getSliderCardLayout, getSliderLayoutViewport } from '../slider-layout.lib'
import { androidSliderItemBoundsStyle, webSliderItemPressableStyle } from '../slider.styles'
import { SliderItemSkeleton } from './skeleton'
import { SliderItemCard } from './slider-item-card'
import { type SliderItemProps, SliderItemSize, WhereIsSlideTitleLocated } from './slider-item.types'
import { useSliderItemFocus } from './useSliderItemFocus'

export const SliderItem = ({
  artwork,
  artworkIcon,
  blurhash,
  borderRadius,
  cardWidth,
  description,
  descriptionBackgroundStyle,
  dpadChainRef,
  focusGate,
  imageHeight,
  imageWidth,
  isDescriptionTitleOnSlideLarge,
  itemRef,
  nextFocusDown,
  nextFocusLeft,
  nextFocusRight,
  nextFocusUp,
  onItemFocus,
  onLongPress,
  onPress,
  onSlideFocus,
  size = SliderItemSize.Small,
  style,
  tabIndex,
  testID,
  textColor,
  title,
  titleTextAlign,
  transform,
  whereIsSlideTitleLocated = WhereIsSlideTitleLocated.Under,
}: SliderItemProps) => {
  const baseWidth = useSliderLayoutBase()
  const {
    handlers: itemFocusHandlers,
    isFocused: isItemFocused,
    nativeFocusable: itemFocusable,
    setItemRef,
  } = useSliderItemFocus({ dpadChainRef, focusGate, itemRef, onItemFocus, onSlideFocus })
  const conditionSize =
    cardWidth ?? getSliderCardLayout(size, getSliderLayoutViewport(baseWidth)).cardWidth
  const radius =
    typeof borderRadius === 'number' ? borderRadius : borderRadius === false ? 0 : RADIUSES.slider
  const textRadius = typeof borderRadius === 'number' ? RADIUSES.slider : radius
  const focusRingElement = isItemFocused ? <SliderFocusRing radius={radius} /> : null
  const card = (
    <SliderItemCard
      size={size}
      style={style}
      title={title}
      radius={radius}
      artwork={artwork}
      blurhash={blurhash}
      transform={transform}
      textColor={textColor}
      textRadius={textRadius}
      imageWidth={imageWidth}
      artworkIcon={artworkIcon}
      description={description}
      imageHeight={imageHeight}
      borderRadius={borderRadius}
      conditionSize={conditionSize}
      titleTextAlign={titleTextAlign}
      focusRingElement={focusRingElement}
      whereIsSlideTitleLocated={whereIsSlideTitleLocated}
      descriptionBackgroundStyle={descriptionBackgroundStyle}
      isDescriptionTitleOnSlideLarge={isDescriptionTitleOnSlideLarge}
    />
  )

  return (
    <ListRowItem>
      <TouchableButton
        testID={testID}
        ref={setItemRef}
        onPress={onPress}
        focusRingDisabled
        tabIndex={tabIndex}
        activeOpacity={0.8}
        nextFocusUp={nextFocusUp}
        focusable={itemFocusable}
        onLongPress={onLongPress}
        nextFocusLeft={nextFocusLeft}
        nextFocusDown={nextFocusDown}
        nextFocusRight={nextFocusRight}
        style={Platform.OS === 'web' ? webSliderItemPressableStyle : undefined}
        {...itemFocusHandlers}
      >
        {Platform.OS === 'android' ? (
          <View style={androidSliderItemBoundsStyle}>{card}</View>
        ) : (
          card
        )}
      </TouchableButton>
    </ListRowItem>
  )
}

// Скелетон прикреплён к элементу как `SliderItem.Skeleton` — единый источник
// плейсхолдера (composition API), геометрия выводится из стилей элемента.
SliderItem.Skeleton = SliderItemSkeleton
