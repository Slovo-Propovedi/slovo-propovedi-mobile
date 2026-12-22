import { Ionicons } from '@expo/vector-icons'
import { type ReactNode, useState } from 'react'
import { Platform, Text, View } from 'react-native'
import { FocusRing } from '../focus-ring/FocusRing'
import { getFocusRingRadius } from '../focus-ring/focusRing.lib'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { TouchableItem } from '../touchable-item'
import { styles } from './CollapsibleGroup.styles'

// Сворачиваемая группа настроек: заголовок (+ опц. иконка/подзаголовок), при
// нажатии раскрывает/скрывает children. Тело рендерится только в раскрытом
// состоянии (условный рендер) — свёрнутые элементы недостижимы и для a11y.
// Свёрнутая группа — один пункт-стоп на всю высоту/ширину; раскрытая — заголовок-
// переключатель и отдельные внутренние контролы. Кольцо рисует контейнер группы
// (заголовок своё кольцо отключает), поэтому фокус на заголовке обводит всю
// группу в обоих состояниях, а не только строку заголовка.
export const CollapsibleGroup = ({
  children,
  expanded,
  icon,
  onToggle,
  subtitle,
  title,
}: {
  children: ReactNode
  expanded: boolean
  icon?: keyof typeof Ionicons.glyphMap
  onToggle: () => void
  subtitle?: string
  title: string
}) => {
  const { currentTheme } = useTheme()
  const [isHeaderFocused, setIsHeaderFocused] = useState(false)

  return (
    <View
      style={[
        styles.container,
        expanded && styles.expandedContainer,
        { backgroundColor: currentTheme.surface },
      ]}
    >
      <TouchableItem
        focusRingDisabled
        onPress={onToggle}
        accessibilityState={{ expanded }}
        onBlur={() => setIsHeaderFocused(false)}
        onFocus={() => setIsHeaderFocused(true)}
        style={[styles.header, !expanded && styles.collapsedHeader]}
      >
        {icon ? (
          <Ionicons size={24} name={icon} style={styles.icon} color={currentTheme.text} />
        ) : null}
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: currentTheme.text }]}>{title}</Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: currentTheme.textMuted }]}>{subtitle}</Text>
          ) : null}
        </View>
        <Ionicons
          size={20}
          style={styles.chevron}
          accessibilityElementsHidden
          color={currentTheme.textMuted}
          importantForAccessibility='no'
          name={expanded ? 'chevron-up' : 'chevron-down'}
        />
      </TouchableItem>
      {expanded ? <View>{children}</View> : null}
      {Platform.OS !== 'ios' && isHeaderFocused ? (
        <FocusRing radius={getFocusRingRadius(styles.container)} />
      ) : null}
    </View>
  )
}
