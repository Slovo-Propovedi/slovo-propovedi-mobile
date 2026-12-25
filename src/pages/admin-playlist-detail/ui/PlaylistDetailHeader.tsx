import Ionicons from '@expo/vector-icons/Ionicons'
import { useRouter } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { type APITypes } from 'shared/api'
import { pluralize } from 'shared/lib/pluralize'
import { CoverImage } from 'shared/ui'
import { COLORS, useTheme } from 'shared/ui/theme'
import { styles } from './styles'

// Шапка детали плейлиста: обложка, название, описание и счётчик.
// «Редактировать» и «Удалить» живут в шапке экрана (headerRight), не в теле.
export const PlaylistDetailHeader = ({
  playlist,
  sermonsCount,
}: {
  playlist: APITypes.PlaylistEntity
  sermonsCount: number
}) => {
  const router = useRouter()
  const { currentTheme } = useTheme()
  const coverId = playlist.cover?.id

  return (
    <View style={styles.header}>
      <View style={styles.artworkWrapper}>
        <CoverImage
          eager
          uri={playlist.artwork}
          style={styles.artwork}
          imageStyle={styles.artwork}
          blurhash={playlist.cover?.blurhash}
          imageWidth={playlist.cover?.imageWidth}
          imageHeight={playlist.cover?.imageHeight}
        />
        {coverId ? (
          <Pressable
            style={styles.coverEdit}
            accessibilityRole='button'
            accessibilityLabel='Изменить обложку'
            onPress={() =>
              router.push({ params: { id: coverId }, pathname: '/admin/covers/[id]/edit' })
            }
          >
            <Ionicons size={18} color={COLORS.white} name='create-outline' />
          </Pressable>
        ) : null}
      </View>
      <Text style={[styles.title, { color: currentTheme.text }]}>{playlist.title}</Text>
      {playlist.description ? (
        <Text style={[styles.description, { color: currentTheme.textMuted }]}>
          {playlist.description}
        </Text>
      ) : null}
      <View style={styles.stats}>
        <View style={[styles.stat, { backgroundColor: currentTheme.surface }]}>
          <Text style={[styles.statLabel, { color: currentTheme.textMuted }]}>Проповеди</Text>
          <Text style={[styles.statValue, { color: currentTheme.text }]}>
            {`${sermonsCount} ${pluralize(sermonsCount, ['проповедь', 'проповеди', 'проповедей'])}`}
          </Text>
        </View>
        <View style={[styles.stat, { backgroundColor: currentTheme.surface }]}>
          <Text style={[styles.statLabel, { color: currentTheme.textMuted }]}>Разделы</Text>
          <Text style={[styles.statValue, { color: currentTheme.text }]}>
            {String(playlist.sections.length)}
          </Text>
        </View>
      </View>
    </View>
  )
}
