import { Pressable, Text } from 'react-native'
import { type APITypes } from 'shared/api'
import { CoverImage } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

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

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole='button'
      accessibilityLabel={`Открыть обложку ${cover.fileName}`}
      style={[styles.tile, { backgroundColor: currentTheme.surface, width: size }]}
    >
      <CoverImage uri={cover.fileUrl} style={[styles.tileImage, { height: size }]} />
      <Text numberOfLines={1} style={[styles.tileName, { color: currentTheme.text }]}>
        {cover.fileName}
      </Text>
    </Pressable>
  )
}
