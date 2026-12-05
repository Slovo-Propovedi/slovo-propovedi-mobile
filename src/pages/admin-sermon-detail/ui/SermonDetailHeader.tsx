import Ionicons from '@expo/vector-icons/Ionicons'
import { useRouter } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { sermonSubtitle } from 'entities/sermon'
import { type APITypes } from 'shared/api'
import { CoverImage } from 'shared/ui'
import { COLORS, useTheme } from 'shared/ui/theme'
import { styles } from './styles'

const COVER_EDIT_LABEL = 'Изменить обложку'

// Шапка детали проповеди: обложка, название и подпись (проповедник · Писание).
// «Редактировать» и «Удалить» живут в шапке экрана (headerRight); карандаш на
// обложке открывает её страницу цветов/BlurHash, когда обложка назначена.
export const SermonDetailHeader = ({ sermon }: { sermon: APITypes.SermonEntity }) => {
  const router = useRouter()
  const { currentTheme } = useTheme()
  const subtitle = sermonSubtitle(sermon)
  const coverId = sermon.cover?.id

  return (
    <View style={styles.header}>
      <View style={styles.artworkWrapper}>
        <CoverImage
          eager
          uri={sermon.artwork}
          style={styles.artwork}
          imageStyle={styles.artwork}
          blurhash={sermon.cover?.blurhash}
          imageWidth={sermon.cover?.imageWidth}
          imageHeight={sermon.cover?.imageHeight}
        />
        {coverId ? (
          <Pressable
            style={styles.coverEdit}
            accessibilityRole='button'
            accessibilityLabel={COVER_EDIT_LABEL}
            onPress={() =>
              router.push({ params: { id: coverId }, pathname: '/admin/covers/[id]/edit' })
            }
          >
            <Ionicons size={18} color={COLORS.white} name='create-outline' />
          </Pressable>
        ) : null}
      </View>
      <Text style={[styles.title, { color: currentTheme.text }]}>{sermon.title}</Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: currentTheme.textMuted }]}>{subtitle}</Text>
      ) : null}
    </View>
  )
}
