import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { Pressable, Switch, Text, View } from 'react-native'
import { buildToggleColors } from 'shared/ui'
import { COLORS, useTheme } from 'shared/ui/theme'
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
  // Same theme-aware switch recipe as the Offline header toggle: the thumb is
  // the full primary and the track is the same hue dimmed, on both platforms.
  const toggleColors = buildToggleColors(currentTheme)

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
            ios_backgroundColor={COLORS.disabled}
            onValueChange={linear => onChange({ ...components, linear })}
            {...toggleColors}
          />
        </View>
      ) : null}
    </View>
  )
}
