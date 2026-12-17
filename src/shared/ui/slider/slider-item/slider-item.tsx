import { Platform, StyleSheet, View } from 'react-native'
import { RADIUSES } from '../../theme/themed'
import { TouchableButton } from '../../touchable-button/TouchableButton'
import { useSliderLayoutBase } from '../lib/useSliderLayoutBase'
import { SliderFocusRing } from '../slider-focus-ring'
import { SliderItemText } from '../slider-item-text/slider-item-text'
import { getSliderCardLayout, getSliderLayoutViewport } from '../slider-layout.lib'
import { androidSliderItemBoundsStyle, webSliderItemPressableStyle } from '../slider.styles'
import { SliderItemSkeleton } from './skeleton'
import { SliderItemArtwork } from './slider-item-artwork'
import { getSliderItemImageHeight, getTitleFontSize } from './slider-item.lib'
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
  dpadEntryRef,
  focusGate,
  imageHeight,
  imageWidth,
  isDescriptionTitleOnSlideLarge,
  itemRef,
  onLongPress,
  onPress,
  onSlideFocus,
  size = SliderItemSize.Small,
  style,
  tabIndex,
  testID,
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
  } = useSliderItemFocus({ dpadEntryRef, focusGate, itemRef, onSlideFocus })
  const conditionSize =
    cardWidth ?? getSliderCardLayout(size, getSliderLayoutViewport(baseWidth)).cardWidth
  const radius = (borderRadius ?? true) ? RADIUSES.slider : 0

  const isTitleOnCard = whereIsSlideTitleLocated === WhereIsSlideTitleLocated.On && !!title
  const isTitleOnCardBottom = whereIsSlideTitleLocated === WhereIsSlideTitleLocated.Both && !!title
  const isTitleUnderCard = whereIsSlideTitleLocated === WhereIsSlideTitleLocated.Under && !!title
  const cardDescription =
    isDescriptionTitleOnSlideLarge && !artworkIcon ? description?.trim() : undefined
  const artworkHeight = getSliderItemImageHeight(conditionSize, transform)
  // Last child + own zIndex: the ring is painted above the artwork.
  const focusRingElement = isItemFocused ? <SliderFocusRing radius={radius} /> : null
  const cardContent = (
    <View style={[styles.component, { borderRadius: radius, width: conditionSize }, style]}>
      <SliderItemArtwork
        size={size}
        title={title}
        radius={radius}
        artwork={artwork}
        blurhash={blurhash}
        transform={transform}
        imageWidth={imageWidth}
        imageHeight={imageHeight}
        artworkIcon={artworkIcon}
        artworkHeight={artworkHeight}
        conditionSize={conditionSize}
        isTitleOnCard={isTitleOnCard}
        titleTextAlign={titleTextAlign}
        cardDescription={cardDescription}
        isTitleOnCardBottom={isTitleOnCardBottom}
        descriptionBackgroundStyle={descriptionBackgroundStyle}
      />
      {isTitleUnderCard ? (
        <SliderItemText
          maxLines={2}
          title={title ?? ''}
          borderRadius={borderRadius}
          style={styles.underCardTitle}
          titleTextAlign={titleTextAlign}
          backgroundStyle={descriptionBackgroundStyle}
          titleFontSize={getTitleFontSize(size, WhereIsSlideTitleLocated.Under)}
        />
      ) : null}
    </View>
  )

  return (
    <TouchableButton
      testID={testID}
      ref={setItemRef}
      onPress={onPress}
      focusRingDisabled
      tabIndex={tabIndex}
      activeOpacity={0.8}
      focusable={itemFocusable}
      onLongPress={onLongPress}
      style={Platform.OS === 'web' ? webSliderItemPressableStyle : undefined}
      {...itemFocusHandlers}
    >
      {Platform.OS === 'android' ? (
        <View style={androidSliderItemBoundsStyle}>
          {cardContent}
          {focusRingElement}
        </View>
      ) : (
        <>
          {cardContent}
          {focusRingElement}
        </>
      )}
    </TouchableButton>
  )
}

// Скелетон прикреплён к элементу как `SliderItem.Skeleton` — единый источник
// плейсхолдера (composition API), геометрия выводится из стилей элемента.
SliderItem.Skeleton = SliderItemSkeleton

const styles = StyleSheet.create({
  component: { minHeight: 50, minWidth: 50 },
  // Подпись под карточкой тянется во всю её ширину — без боковых отступов.
  underCardTitle: { paddingHorizontal: 0 },
})
