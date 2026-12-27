import { type ReactNode } from 'react'
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import { SliderItemText } from '../slider-item-text/slider-item-text'
import {
  type SliderItemTextAlign,
  type SliderItemTextBackgroundStyle,
} from '../slider-item-text/slider-item-text.types'
import { SliderItemArtwork } from './slider-item-artwork'
import {
  getSliderItemImageHeight,
  getSliderItemTitleFlags,
  getTitleFontSize,
} from './slider-item.lib'
import {
  type SliderItemSize,
  type SliderItemTransform,
  WhereIsSlideTitleLocated,
} from './slider-item.types'

interface SliderItemCardProps {
  artwork: null | string | undefined
  artworkIcon?: ReactNode
  blurhash?: null | string
  borderRadius?: boolean | number
  conditionSize: number
  description?: string
  descriptionBackgroundStyle?: SliderItemTextBackgroundStyle
  focusRingElement: ReactNode
  imageHeight?: null | number
  imageWidth?: null | number
  isDescriptionTitleOnSlideLarge?: boolean
  radius: number
  size: SliderItemSize
  style?: StyleProp<ViewStyle>
  textColor?: string
  textRadius?: number
  title?: string
  titleTextAlign?: SliderItemTextAlign
  transform?: SliderItemTransform
  whereIsSlideTitleLocated: WhereIsSlideTitleLocated
}

export const SliderItemCard = ({
  artwork,
  artworkIcon,
  blurhash,
  borderRadius,
  conditionSize,
  description,
  descriptionBackgroundStyle,
  focusRingElement,
  imageHeight,
  imageWidth,
  isDescriptionTitleOnSlideLarge,
  radius,
  size,
  style,
  textColor,
  textRadius = radius,
  title,
  titleTextAlign,
  transform,
  whereIsSlideTitleLocated,
}: SliderItemCardProps) => {
  const { cardDescription, isTitleOnCard, isTitleOnCardBottom, isTitleUnderCard } =
    getSliderItemTitleFlags({
      description,
      hasArtworkIcon: !!artworkIcon,
      hasTitle: !!title,
      isDescriptionTitleOnSlideLarge,
      whereIsSlideTitleLocated,
    })
  const artworkHeight = getSliderItemImageHeight(conditionSize, transform)
  const content = (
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
          textColor={textColor}
          borderRadius={borderRadius}
          textBorderRadius={textRadius}
          style={styles.underCardTitle}
          titleTextAlign={titleTextAlign}
          backgroundStyle={descriptionBackgroundStyle}
          titleFontSize={getTitleFontSize(size, WhereIsSlideTitleLocated.Under)}
        />
      ) : null}
    </View>
  )

  return (
    <>
      {content}
      {focusRingElement}
    </>
  )
}

const styles = StyleSheet.create({
  component: { minHeight: 50, minWidth: 50 },
  // Подпись под карточкой тянется во всю её ширину — без боковых отступов.
  underCardTitle: { paddingHorizontal: 0 },
})
