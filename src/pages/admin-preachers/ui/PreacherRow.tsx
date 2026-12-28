import { Text } from 'react-native'
import { type PreacherItem } from 'entities/preacher'
import { BRAND_PLACEHOLDER_BLURHASH } from 'shared/brand'
import { APP_ICON_URI } from 'shared/lib/app-icon'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { CoverImage } from 'shared/ui'
import { useTheme, withAlpha } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { PreacherRowSkeleton } from './PreacherRowSkeleton'
import { styles } from './styles'

const FOCUSED_ROW_ALPHA = 0.12

/**
 * One preacher in the catalog: avatar thumbnail (branded placeholder when the
 * preacher has no avatar) and the full name.
 * @param props - Preacher entity and open handler.
 * @param props.listFocus - Row focus gate (highlight and roving tab stop).
 * @param props.onPress - Opens the preacher editor.
 * @param props.preacher - Preacher shown in the row.
 */
export const PreacherRow = ({
  listFocus,
  onPress,
  preacher,
}: {
  listFocus?: ListFocusGate
  onPress: () => void
  preacher: PreacherItem
}) => {
  const { currentTheme } = useTheme()
  const hasAvatar = preacher.avatar !== null

  return (
    <TouchableItem
      onPress={onPress}
      ref={listFocus?.rowRef}
      onBlur={listFocus?.onBlur}
      onFocus={listFocus?.onFocus}
      tabIndex={listFocus?.tabIndex}
      accessibilityLabel={`Открыть проповедника ${preacher.name}`}
      style={[
        styles.row,
        { backgroundColor: currentTheme.surface },
        listFocus?.highlighted === true && {
          backgroundColor: withAlpha(currentTheme.primary, FOCUSED_ROW_ALPHA),
        },
      ]}
    >
      <CoverImage
        style={styles.avatar}
        uri={hasAvatar ? preacher.avatar : APP_ICON_URI}
        blurhash={hasAvatar ? undefined : BRAND_PLACEHOLDER_BLURHASH}
      />
      <Text numberOfLines={2} style={[styles.rowName, { color: currentTheme.text }]}>
        {preacher.name}
      </Text>
    </TouchableItem>
  )
}

// Скелетон прикреплён к строке как `PreacherRow.Skeleton` — единый источник
// плейсхолдера для этой сущности.
PreacherRow.Skeleton = PreacherRowSkeleton
