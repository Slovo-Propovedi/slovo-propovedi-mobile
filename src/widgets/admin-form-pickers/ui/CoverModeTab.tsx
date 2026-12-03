import { Text } from 'react-native'
import { PressableButton } from 'shared/ui/pressable-button'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

/**
 * Вкладка переключения режима модалки обложки (поиск / библиотека).
 * @param props - Подпись, активность и обработчик нажатия.
 * @param props.isActive - Выбран ли режим вкладки.
 * @param props.label - Подпись вкладки.
 * @param props.onPress - Переключает режим модалки.
 */
export const CoverModeTab = ({
  isActive,
  label,
  onPress,
}: {
  isActive: boolean
  label: string
  onPress: () => void
}) => {
  const { currentTheme } = useTheme()

  return (
    <PressableButton
      onPress={onPress}
      accessibilityRole='tab'
      accessibilityLabel={label}
      accessibilityState={{ selected: isActive }}
      style={[
        styles.modeTab,
        { borderBottomColor: isActive ? currentTheme.primary : 'transparent' },
      ]}
    >
      <Text
        style={[
          styles.modeTabLabel,
          { color: isActive ? currentTheme.primary : currentTheme.textMuted },
        ]}
      >
        {label}
      </Text>
    </PressableButton>
  )
}
