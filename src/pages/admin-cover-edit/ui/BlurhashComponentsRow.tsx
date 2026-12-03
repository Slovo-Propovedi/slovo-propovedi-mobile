import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { Pressable, Switch, Text, View } from 'react-native'
import { useTheme } from 'shared/ui/theme'
import { type BlurhashComponents } from '../lib/useCoverRecalculate'
import { BlurhashComponentInput } from './BlurhashComponentInput'
import { styles } from './styles'

const LABEL = 'Компоненты BlurHash'
const LINEAR_LABEL = 'Линейная интерполяция'

export const BlurhashComponentsRow = ({
  components,
  onChange,
}: {
  components: BlurhashComponents
  onChange: (components: BlurhashComponents) => void
}) => {
  const { currentTheme } = useTheme()
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <View>
      <View style={styles.colorRow}>
        <Text style={[styles.colorRowLabel, { color: currentTheme.text }]}>{LABEL}</Text>
        <BlurhashComponentInput
          value={components.x}
          onCommit={x => onChange({ ...components, x })}
          accessibilityLabel='Компонентов по горизонтали'
        />
        <Text style={{ color: currentTheme.textMuted }}>×</Text>
        <BlurhashComponentInput
          value={components.y}
          accessibilityLabel='Компонентов по вертикали'
          onCommit={y => onChange({ ...components, y })}
        />
        <Pressable
          accessibilityRole='button'
          style={styles.eyedropperButton}
          accessibilityState={{ expanded: isExpanded }}
          onPress={() => setIsExpanded(value => !value)}
          accessibilityLabel='Дополнительные настройки BlurHash'
        >
          <Ionicons
            size={22}
            color={currentTheme.textMuted}
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
          />
        </Pressable>
      </View>
      {isExpanded ? (
        <View style={[styles.colorRow, { justifyContent: 'flex-end' }]}>
          <Text style={{ color: currentTheme.text }}>{LINEAR_LABEL}</Text>
          <Switch
            value={components.linear}
            accessibilityLabel={LINEAR_LABEL}
            onValueChange={linear => onChange({ ...components, linear })}
            trackColor={{ false: currentTheme.surface, true: currentTheme.primary }}
          />
        </View>
      ) : null}
    </View>
  )
}
