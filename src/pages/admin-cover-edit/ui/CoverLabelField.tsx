import { TextInput, View } from 'react-native'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { FormGroupTitle, useFormFieldScroll } from 'shared/ui/form'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

const LABEL_TITLE = 'Название'

/**
 * Editable cover label island: a human-readable name used by catalog search;
 * the file name stays untouched. Empty input is saved as `null`.
 * @param props - Draft label and its change handler.
 * @param props.isDisabled - Locks the input until fresh cover data loads.
 * @param props.label - Draft label text.
 * @param props.onChangeLabel - Receives the raw input.
 */
export const CoverLabelField = ({
  isDisabled = false,
  label,
  onChangeLabel,
}: {
  isDisabled?: boolean
  label: string
  onChangeLabel: (label: string) => void
}) => {
  const { currentTheme } = useTheme()
  const scrollFieldIntoView = useFormFieldScroll()

  return (
    <View style={[styles.sectionCard, { backgroundColor: currentTheme.surface }]}>
      <FormGroupTitle style={[styles.sectionTitle, { color: currentTheme.text }]}>
        {LABEL_TITLE}
      </FormGroupTitle>
      <TextInput
        value={label}
        editable={!isDisabled}
        onChangeText={onChangeLabel}
        maxLength={INPUT_LIMITS.cover.label}
        placeholder='Например, «Пасха 2026»'
        accessibilityLabel='Название обложки'
        onFocus={scrollFieldIntoView ?? undefined}
        placeholderTextColor={currentTheme.placeholder}
        style={[
          styles.labelInput,
          { borderColor: currentTheme.textMuted, color: currentTheme.text },
        ]}
      />
    </View>
  )
}
