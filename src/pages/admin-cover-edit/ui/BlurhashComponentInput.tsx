import { useState } from 'react'
import { TextInput } from 'react-native'
import { useFormFieldScroll } from 'shared/ui/form'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

const MIN_COMPONENT = 1
const MAX_COMPONENT = 9

const parseComponent = (value: string): null | number => {
  const parsed = Number.parseInt(value, 10)
  if (Number.isNaN(parsed)) return null

  return Math.min(MAX_COMPONENT, Math.max(MIN_COMPONENT, parsed))
}

// Numeric BlurHash component field. Keeps a local draft so the input can be
// cleared freely: only valid values are committed, and leaving the field empty
// falls back to the last committed value.
export const BlurhashComponentInput = ({
  accessibilityLabel,
  isDisabled = false,
  onCommit,
  value,
}: {
  accessibilityLabel: string
  isDisabled?: boolean
  onCommit: (value: number) => void
  value: number
}) => {
  const { currentTheme } = useTheme()
  const scrollFieldIntoView = useFormFieldScroll()
  const [draft, setDraft] = useState(String(value))
  const [lastValue, setLastValue] = useState(value)

  if (lastValue !== value) {
    setLastValue(value)
    setDraft(String(value))
  }

  const handleChange = (text: string) => {
    setDraft(text)
    const next = parseComponent(text)
    if (next === null || next === value) return

    setDraft(String(next))
    onCommit(next)
  }

  return (
    <TextInput
      value={draft}
      editable={!isDisabled}
      keyboardType='number-pad'
      onChangeText={handleChange}
      onBlur={() => setDraft(String(value))}
      accessibilityLabel={accessibilityLabel}
      onFocus={scrollFieldIntoView ?? undefined}
      style={[
        styles.componentInput,
        { backgroundColor: currentTheme.background, borderColor: currentTheme.textMuted },
        { color: currentTheme.text },
      ]}
    />
  )
}
