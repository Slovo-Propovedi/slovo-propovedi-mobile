import { Pressable, Text } from 'react-native'
import { type APITypes } from 'shared/api'
import { CoverImage } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

/**
 * One cover in the grid: the image and a two-line caption that prefers the
 * human-readable label and falls back to the file name.
 * @param props - Cover entity, tile side and open handler.
 * @param props.cover - Cover shown in the tile.
 * @param props.onPress - Opens the cover editor.
 * @param props.size - Square image side in points.
 */
export const CoverTile = ({
  cover,
  onPress,
  size,
}: {
  cover: APITypes.CoverDto
  onPress: () => void
  size: number
}) => {
  const { currentTheme } = useTheme()
  const caption = cover.label ?? cover.fileName

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole='button'
      accessibilityLabel={`Открыть обложку ${caption}`}
      style={[styles.tile, { backgroundColor: currentTheme.surface, width: size }]}
    >
      <CoverImage
        uri={cover.fileUrl}
        blurhash={cover.blurhash}
        imageWidth={cover.imageWidth}
        imageHeight={cover.imageHeight}
        style={[styles.tileImage, { height: size }]}
      />
      <Text numberOfLines={2} style={[styles.tileName, { color: currentTheme.text }]}>
        {caption}
      </Text>
    </Pressable>
  )
}
