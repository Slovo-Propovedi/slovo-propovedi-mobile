import { Text, View } from 'react-native'
import { type APITypes } from 'shared/api'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { AdminFlagRowSkeleton, MovingText } from 'shared/ui'
import { useTheme, withAlpha } from 'shared/ui/theme'
import { TouchableItem } from 'shared/ui/touchable-item'
import { styles } from './styles'

const ENABLED_LABEL = 'Включён'
const DISABLED_LABEL = 'Выключен'
const FOCUSED_ROW_ALPHA = 0.12

// Карточка фича-флага в списке админки: название, ключ и бейдж глобального
// состояния (enabled).
export const AdminFlagRow = ({
  item,
  listFocus,
  onPress,
}: {
  item: APITypes.FeatureFlag
  listFocus?: ListFocusGate
  onPress: () => void
}) => {
  const { currentTheme } = useTheme()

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
      <View style={styles.rowBody}>
        <MovingText text={item.title} style={styles.rowTitle} />
        <Text numberOfLines={1} style={[styles.rowMeta, { color: currentTheme.textMuted }]}>
          {item.key}
        </Text>
      </View>
      <View
        style={[
          styles.badge,
          { backgroundColor: item.enabled ? currentTheme.primary : currentTheme.skeleton },
        ]}
      >
        <Text style={[styles.badgeText, { color: currentTheme.text }]}>
          {item.enabled ? ENABLED_LABEL : DISABLED_LABEL}
        </Text>
      </View>
    </TouchableItem>
  )
}

// Скелетон прикреплён к строке как `AdminFlagRow.Skeleton` — единый источник
// плейсхолдера для этой сущности.
AdminFlagRow.Skeleton = AdminFlagRowSkeleton
