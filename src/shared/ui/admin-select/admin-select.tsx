import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Modal } from '../modal'
import { ModalCloseButton } from '../modal-header/ModalCloseButton'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { TouchableItem } from '../touchable-item'
import { styles } from './styles'

export interface AdminSelectOption<T extends string> {
  /** Вариант виден, но не выбирается; `hint` объясняет почему. */
  disabled?: boolean
  hint?: string
  label: string
  value: T
}

// Компактный селект для шапок админских списков: открывает модалку с
// вариантами и показывает выбранную метку на триггере. Как SelectField в
// формах, но без подписи-лейбла и на всю ширину строки контролов.
export const AdminSelect = <T extends string>({
  accessibilityHint,
  accessibilityLabel,
  onChange,
  options,
  value,
}: {
  accessibilityHint?: string
  accessibilityLabel?: string
  onChange: (value: T) => void
  options: AdminSelectOption<T>[]
  value: T
}) => {
  const { currentTheme } = useTheme()
  const [isOpen, setIsOpen] = useState(false)
  const selectedLabel = options.find(option => option.value === value)?.label ?? value

  const handleSelect = (nextValue: T) => {
    onChange(nextValue)
    setIsOpen(false)
  }

  return (
    <View style={styles.wrapper}>
      <TouchableItem
        onPress={() => setIsOpen(true)}
        accessibilityHint={accessibilityHint}
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.trigger,
          { backgroundColor: currentTheme.surface, borderColor: currentTheme.textMuted },
        ]}
      >
        <Text style={[styles.triggerText, { color: currentTheme.text }]}>{selectedLabel}</Text>
        <Ionicons size={18} name='chevron-down' color={currentTheme.textMuted} />
      </TouchableItem>
      <Modal visible={isOpen} onBackdropPress={() => setIsOpen(false)}>
        <View style={styles.modal}>
          <View style={styles.closeRow}>
            <ModalCloseButton onPress={() => setIsOpen(false)} />
          </View>
          {options.map(option => {
            const isSelected = option.value === value
            const isDisabled = option.disabled ?? false

            return (
              <TouchableItem
                key={option.value}
                disabled={isDisabled}
                onPress={() => handleSelect(option.value)}
                accessibilityHint={isDisabled ? option.hint : undefined}
                accessibilityState={{ disabled: isDisabled, selected: isSelected }}
                style={[
                  styles.option,
                  { borderColor: isSelected ? currentTheme.primary : 'transparent' },
                ]}
              >
                <Text
                  style={[
                    styles.optionLabel,
                    { color: isDisabled ? currentTheme.textMuted : currentTheme.text },
                  ]}
                >
                  {option.label}
                </Text>
                {isSelected ? (
                  <Ionicons size={20} name='checkmark' color={currentTheme.primary} />
                ) : (
                  <View style={styles.optionSpacer} />
                )}
              </TouchableItem>
            )
          })}
        </View>
      </Modal>
    </View>
  )
}
