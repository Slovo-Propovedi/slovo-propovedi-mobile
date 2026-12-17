import { type ReactNode } from 'react'
import { Text, View } from 'react-native'
import { MovingText } from 'shared/ui'
import { useLayoutBaseWidth } from 'shared/ui/layout'
import { useTheme } from 'shared/ui/theme'
import { ListItemArtwork } from './ListItemArtwork'
import { createListItemBaseStyles } from './styles'
import { type ListItemVariant } from './types'

export const ListItemBaseContent = ({
  artwork,
  artworkNode,
  badges,
  blurhash,
  imageHeight,
  imageWidth,
  isFocusGated,
  movingTitle,
  subtitle,
  title,
  variant,
}: {
  artwork?: null | string
  artworkNode?: ReactNode
  badges?: ReactNode
  blurhash?: null | string
  imageHeight?: null | number
  imageWidth?: null | number
  isFocusGated: boolean
  movingTitle: boolean
  subtitle?: string
  title: string
  variant: ListItemVariant
}) => {
  const { currentTheme } = useTheme()
  const baseWidth = useLayoutBaseWidth()
  const styles = createListItemBaseStyles(currentTheme, baseWidth, isFocusGated)
  const isSurface = variant === 'surface'
  const titleStyle = isSurface ? styles.surfaceTitle : styles.cardTitle
  const subtitleStyle = isSurface ? styles.surfaceSubtitle : styles.cardSubtitle

  return (
    <View style={isSurface ? styles.body : styles.cardBody}>
      <View style={styles.header}>
        {artworkNode ??
          (artwork == null ? null : (
            <ListItemArtwork
              uri={artwork}
              variant={variant}
              blurhash={blurhash}
              imageWidth={imageWidth}
              imageHeight={imageHeight}
            />
          ))}
        <View style={styles.texts}>
          {movingTitle ? (
            <MovingText text={title} style={titleStyle} />
          ) : (
            <Text style={titleStyle}>{title}</Text>
          )}
          {subtitle ? (
            <Text numberOfLines={1} style={subtitleStyle}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {badges}
    </View>
  )
}
