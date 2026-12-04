import { type ReactNode } from 'react'
import { View } from 'react-native'
import { CoverImage } from '../../cover-image/cover-image'
import { PlaylistLetterAvatar } from '../../PlaylistLetterAvatar'
import { useTheme } from '../../theme/ThemeContext/useTheme'
import {
  type SliderItemTextAlign,
  type SliderItemTextBackgroundStyle,
} from '../slider-item-text/slider-item-text.types'
import { CardOverlay } from './card-overlay'
import { styles } from './slider-item-artwork.styles'
import { type SliderItemSize, type SliderItemTransform } from './slider-item.types'
import { TitleOnIconCard } from './title-on-icon-card'

// Artwork area of a slider card: an icon node, a real cover, or — when neither
// is present — the shared blurred letter tile. The on-card title/description
// overlay is layered inside each branch so it always sits above the artwork;
// the letter is dropped under an on-card title so the two never overlap.
export const SliderItemArtwork = ({
  artwork,
  artworkHeight,
  artworkIcon,
  blurhash,
  cardDescription,
  conditionSize,
  descriptionBackgroundStyle,
  imageHeight,
  imageWidth,
  isTitleOnCard,
  isTitleOnCardBottom,
  radius,
  size,
  title,
  titleTextAlign,
  transform,
}: {
  artwork: null | string | undefined
  artworkHeight: number
  artworkIcon?: ReactNode
  /** BlurHash обложки: заглушка, пока картинка грузится. */
  blurhash?: null | string
  cardDescription?: string
  conditionSize: number
  descriptionBackgroundStyle?: SliderItemTextBackgroundStyle
  /** Высота оригинала: аспект декодирования заглушки. */
  imageHeight?: null | number
  /** Ширина оригинала: аспект декодирования заглушки. */
  imageWidth?: null | number
  isTitleOnCard: boolean
  isTitleOnCardBottom: boolean
  radius: number
  size: SliderItemSize
  title?: string
  titleTextAlign?: SliderItemTextAlign
  transform?: SliderItemTransform
}) => {
  const { currentTheme } = useTheme()

  const overlay =
    isTitleOnCard || isTitleOnCardBottom || cardDescription ? (
      <CardOverlay
        size={size}
        title={title ?? ''}
        transform={transform}
        description={cardDescription}
        titleTextAlign={titleTextAlign}
        isTitleBottom={isTitleOnCardBottom}
        backgroundStyle={descriptionBackgroundStyle}
      />
    ) : null

  if (artworkIcon)
    return (
      <View
        style={[
          styles.iconBackground,
          { backgroundColor: currentTheme.surface, borderRadius: radius, height: artworkHeight },
        ]}
      >
        {artworkIcon}
        {isTitleOnCard || isTitleOnCardBottom ? (
          <TitleOnIconCard
            size={size}
            title={title ?? ''}
            isBottom={isTitleOnCardBottom}
            titleTextAlign={titleTextAlign}
            backgroundStyle={descriptionBackgroundStyle}
          />
        ) : null}
      </View>
    )

  if (artwork)
    return (
      <CoverImage
        uri={artwork}
        blurhash={blurhash}
        imageWidth={imageWidth}
        imageHeight={imageHeight}
        style={[styles.imageBackground, { borderRadius: radius, height: artworkHeight }]}
      >
        {overlay}
      </CoverImage>
    )

  return (
    <View
      style={[
        styles.imageBackground,
        styles.letterBackground,
        { borderRadius: radius, height: artworkHeight },
      ]}
    >
      <PlaylistLetterAvatar
        fill
        title={title ?? ''}
        size={conditionSize}
        borderRadius={radius}
        showLetter={!isTitleOnCard && !isTitleOnCardBottom}
      />
      {overlay}
    </View>
  )
}
