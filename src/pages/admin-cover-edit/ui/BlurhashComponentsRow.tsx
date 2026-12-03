import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { Pressable, Switch, Text, TextInput, View } from 'react-native'
import { useTheme } from 'shared/ui/theme'
import { type BlurhashComponents } from '../lib/useCoverRecalculate'
import { styles } from './styles'

const MIN_COMPONENT = 1
const MAX_COMPONENT = 9
const LABEL = 'Компоненты BlurHash'
const LINEAR_LABEL = 'Линейная интерполяция'

const parseComponent = (value: string): null | number => {
  const parsed = Number.parseInt(value, 10)
  if (Number.isNaN(parsed)) return null

  return Math.min(MAX_COMPONENT, Math.max(MIN_COMPONENT, parsed))
}

export const BlurhashComponentsRow = ({
  components,
  onChange,
}: {
  components: BlurhashComponents
  onChange: (components: BlurhashComponents) => void
}) => {
  const { currentTheme } = useTheme()
  const [isExpanded, setIsExpanded] = useState(false)
  const inputStyle = [
    styles.componentInput,
    { backgroundColor: currentTheme.background, borderColor: currentTheme.textMuted },
  ]

  return (
    <View>
      <View style={styles.colorRow}>
        <Text style={[styles.colorRowLabel, { color: currentTheme.text }]}>{LABEL}</Text>
        <TextInput
          keyboardType='number-pad'
          value={String(components.x)}
          accessibilityLabel='Компонентов по горизонтали'
          style={[inputStyle, { color: currentTheme.text }]}
          onChangeText={text => {
            const x = parseComponent(text)
            if (x !== null) onChange({ ...components, x })
          }}
        />
        <Text style={{ color: currentTheme.textMuted }}>×</Text>
        <TextInput
          keyboardType='number-pad'
          value={String(components.y)}
          accessibilityLabel='Компонентов по вертикали'
          style={[inputStyle, { color: currentTheme.text }]}
          onChangeText={text => {
            const y = parseComponent(text)
            if (y !== null) onChange({ ...components, y })
          }}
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
