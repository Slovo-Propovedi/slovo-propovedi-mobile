import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native'
import { useFormFieldScroll } from 'shared/ui/form'
import { COLORS, useTheme } from 'shared/ui/theme'
import { isValidHexColor, normalizeHexColor } from '../lib/colorValidation'
import { RegenerateButton } from './RegenerateButton'
import { COLOR_ACTION_HIT_SLOP, styles } from './styles'

const HEX_DIGITS = 6
const HASH_PREFIX = '#'

// One editable colour: swatch, a six-digit HEX field and the per-row actions.
// The `#` is a static prefix outside the input, so it cannot be deleted and the
// field keeps the width of the six digits it actually edits.
export const ColorRow = ({
  color,
  isDisabled = false,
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
  isDisabled?: boolean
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
  const scrollFieldIntoView = useFormFieldScroll()
  const [draft, setDraft] = useState<null | string>(null)
  const digits = draft ?? color?.replace(HASH_PREFIX, '') ?? ''
  const isInvalid =
    draft !== null && draft.length === HEX_DIGITS && !isValidHexColor(`${HASH_PREFIX}${draft}`)

  const commit = () => {
    if (draft === null) return

    const candidate = `${HASH_PREFIX}${draft}`
    if (isValidHexColor(candidate)) onChange(normalizeHexColor(candidate))
    setDraft(null)
  }

  const handleChange = (value: string) => {
    // Pasting a full `#rrggbb` keeps only the six editable digits.
    setDraft(value.replaceAll(HASH_PREFIX, '').slice(0, HEX_DIGITS))
  }

  return (
    <View style={styles.colorRow}>
      <Text style={[styles.colorRowLabel, { color: currentTheme.text }]}>{label}</Text>
      <Pressable
        disabled={isDisabled}
        onPress={onOpenPalette}
        accessibilityRole='button'
        accessibilityLabel={`Палитра: ${label}`}
        style={[
          styles.swatch,
          { backgroundColor: color ?? currentTheme.surface, borderColor: currentTheme.textMuted },
        ]}
      />
      <View
        style={[
          styles.hexField,
          { borderColor: isInvalid ? COLORS.error : currentTheme.textMuted },
        ]}
      >
        <Text style={[styles.hexPrefix, { color: currentTheme.textMuted }]}>{HASH_PREFIX}</Text>
        <TextInput
          value={digits}
          onBlur={commit}
          autoCorrect={false}
          autoCapitalize='none'
          editable={!isDisabled}
          maxLength={HEX_DIGITS}
          onSubmitEditing={commit}
          onChangeText={handleChange}
          accessibilityLabel={`HEX: ${label}`}
          onFocus={scrollFieldIntoView ?? undefined}
          style={[styles.hexInput, { color: currentTheme.text }]}
        />
      </View>
      <Pressable
        accessibilityRole='button'
        onPress={onToggleEyedropper}
        hitSlop={COLOR_ACTION_HIT_SLOP}
        accessibilityLabel={`Пипетка: ${label}`}
        disabled={isEyedropperBusy || isDisabled}
        accessibilityState={{ selected: isSampling }}
        style={[
          styles.colorActionButton,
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
        isDisabled={isDisabled}
        isBusy={isRecalculating}
        accessibilityLabel={regenerateLabel}
      />
    </View>
  )
}
