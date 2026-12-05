import { CoverImage } from 'shared/ui'
import { useLayoutBaseWidth } from 'shared/ui/layout'
import { useTheme } from 'shared/ui/theme'
import { createListItemBaseStyles } from './styles'
import { type ListItemVariant } from './types'

export const ListItemArtwork = ({
  blurhash,
  imageHeight,
  imageWidth,
  uri,
  variant,
}: {
  blurhash?: null | string
  imageHeight?: null | number
  imageWidth?: null | number
  uri: null | string
  variant: ListItemVariant
}) => {
  const { currentTheme } = useTheme()
  const baseWidth = useLayoutBaseWidth()
  const styles = createListItemBaseStyles(currentTheme, baseWidth)

  return (
    <CoverImage
      uri={uri}
      blurhash={blurhash}
      imageWidth={imageWidth}
      imageHeight={imageHeight}
      style={variant === 'card' ? styles.cardArtwork : styles.surfaceArtwork}
    />
  )
}
