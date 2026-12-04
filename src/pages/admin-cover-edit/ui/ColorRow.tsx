import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native'
import { COLORS, useTheme } from 'shared/ui/theme'
import { isValidHexColor, normalizeHexColor } from '../lib/colorValidation'
import { RegenerateButton } from './RegenerateButton'
import { styles } from './styles'

export const ColorRow = ({
  color,
  isEyedropperBusy,
  isRecalculating,
  isSampling,
  label,
  onChange,
  onOpenPalette,
  onRecalculate,
  onToggleEyedropper,
  regenerateLabel,
}: {
  color: null | string
  isEyedropperBusy: boolean
  isRecalculating: boolean
  isSampling: boolean
  label: string
  onChange: (color: null | string) => void
  onOpenPalette: () => void
  onRecalculate: () => void
  onToggleEyedropper: () => void
  regenerateLabel: string
}) => {
  const { currentTheme } = useTheme()
  const [draft, setDraft] = useState<null | string>(null)
  const isEditing = draft !== null
  const text = draft ?? color ?? ''
  const isInvalid = isEditing && text.length > 0 && !isValidHexColor(text)

  const commit = () => {
    if (draft !== null && isValidHexColor(draft)) onChange(normalizeHexColor(draft))
    setDraft(null)
  }

  return (
    <View style={styles.colorRow}>
      <Text style={[styles.colorRowLabel, { color: currentTheme.text }]}>{label}</Text>
      <Pressable
        onPress={onOpenPalette}
        accessibilityRole='button'
        accessibilityLabel={`Палитра: ${label}`}
        style={[
          styles.swatch,
          { backgroundColor: color ?? currentTheme.surface, borderColor: currentTheme.textMuted },
        ]}
      />
      {isEditing ? (
        <TextInput
          autoFocus
          value={text}
          onBlur={commit}
          autoCorrect={false}
          autoCapitalize='none'
          onChangeText={setDraft}
          onSubmitEditing={commit}
          accessibilityLabel={`HEX: ${label}`}
          style={[
            styles.hexInput,
            {
              borderColor: isInvalid ? COLORS.error : currentTheme.primary,
              color: currentTheme.text,
            },
          ]}
        />
      ) : (
        <Pressable
          accessibilityRole='button'
          onPress={() => setDraft(color ?? '')}
          accessibilityLabel={`Изменить HEX: ${label}`}
        >
          <Text style={[styles.hexText, { color: currentTheme.text }]}>{color ?? '—'}</Text>
        </Pressable>
      )}
      <Pressable
        accessibilityRole='button'
        disabled={isEyedropperBusy}
        onPress={onToggleEyedropper}
        accessibilityLabel={`Пипетка: ${label}`}
        accessibilityState={{ selected: isSampling }}
        style={[
          styles.eyedropperButton,
          isSampling && [styles.eyedropperActive, { borderColor: COLORS.primary }],
        ]}
      >
        {isEyedropperBusy ? (
          <ActivityIndicator color={currentTheme.primary} />
        ) : (
          <Ionicons
            size={22}
            name='eyedrop-outline'
            color={isSampling ? COLORS.primary : currentTheme.textMuted}
          />
        )}
      </Pressable>
      <RegenerateButton
        onPress={onRecalculate}
        isBusy={isRecalculating}
        accessibilityLabel={regenerateLabel}
      />
    </View>
  )
}
