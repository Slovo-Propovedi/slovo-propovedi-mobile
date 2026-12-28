import { Pressable, Text } from 'react-native'
import { type PreacherItem } from 'entities/preacher'
import { BRAND_PLACEHOLDER_BLURHASH } from 'shared/brand'
import { APP_ICON_URI } from 'shared/lib/app-icon'
import { CoverImage } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { PreacherRowSkeleton } from './PreacherRowSkeleton'
import { styles } from './styles'

/**
 * One preacher in the catalog: avatar thumbnail (branded placeholder when the
 * preacher has no avatar) and the full name.
 * @param props - Preacher entity and open handler.
 * @param props.onPress - Opens the preacher editor.
 * @param props.preacher - Preacher shown in the row.
 */
export const PreacherRow = ({
  onPress,
  preacher,
}: {
  onPress: () => void
  preacher: PreacherItem
}) => {
  const { currentTheme } = useTheme()
  const hasAvatar = preacher.avatar !== null

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole='button'
      accessibilityLabel={`Открыть проповедника ${preacher.name}`}
      style={[styles.row, { backgroundColor: currentTheme.surface }]}
    >
      <CoverImage
        style={styles.avatar}
        uri={hasAvatar ? preacher.avatar : APP_ICON_URI}
        blurhash={hasAvatar ? undefined : BRAND_PLACEHOLDER_BLURHASH}
      />
      <Text numberOfLines={2} style={[styles.rowName, { color: currentTheme.text }]}>
        {preacher.name}
      </Text>
    </Pressable>
  )
}

// Скелетон прикреплён к строке как `PreacherRow.Skeleton` — единый источник
// плейсхолдера для этой сущности.
PreacherRow.Skeleton = PreacherRowSkeleton
