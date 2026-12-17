import { Text, View } from 'react-native'
import { ROLE_LABELS } from 'entities/auth'
import { type APITypes } from 'shared/api'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { AdminUserRowSkeleton, MovingText } from 'shared/ui'
import { useTheme, withAlpha } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { styles } from './styles'

const FOCUSED_ROW_ALPHA = 0.12

// Карточка пользователя в списке админки: аватар-инициал, имя, email и бейджи
// роли и логина.
export const AdminUserRow = ({
  item,
  listFocus,
  onPress,
}: {
  item: APITypes.UserResponse
  listFocus?: ListFocusGate
  onPress: () => void
}) => {
  const { currentTheme } = useTheme()
  const initial = item.name.slice(0, 1).toUpperCase()

  return (
    <TouchableItem
      onPress={onPress}
      ref={listFocus?.rowRef}
      onBlur={listFocus?.onBlur}
      onFocus={listFocus?.onFocus}
      tabIndex={listFocus?.tabIndex}
      style={[
        styles.row,
        { backgroundColor: currentTheme.surface },
        listFocus?.highlighted === true && {
          backgroundColor: withAlpha(currentTheme.primary, FOCUSED_ROW_ALPHA),
        },
      ]}
    >
      <View style={[styles.avatar, { backgroundColor: currentTheme.primary }]}>
        <Text style={styles.avatarText}>{initial}</Text>
      </View>
      <View style={styles.rowBody}>
        <MovingText text={item.name} style={styles.rowTitle} />
        <Text numberOfLines={1} style={[styles.rowMeta, { color: currentTheme.textMuted }]}>
          {item.email}
        </Text>
        <View style={styles.badgeRow}>
          <View style={[styles.badge, { backgroundColor: currentTheme.primary }]}>
            <Text style={[styles.badgeText, { color: currentTheme.text }]}>
              {ROLE_LABELS[item.role]}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: currentTheme.skeleton }]}>
            <Text style={[styles.badgeText, { color: currentTheme.text }]}>{item.username}</Text>
          </View>
        </View>
      </View>
    </TouchableItem>
  )
}

// Скелетон прикреплён к строке как `AdminUserRow.Skeleton` — единый источник
// плейсхолдера для этой сущности.
AdminUserRow.Skeleton = AdminUserRowSkeleton
