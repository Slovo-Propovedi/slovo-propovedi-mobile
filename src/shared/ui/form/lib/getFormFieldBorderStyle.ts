import { COLORS } from '../../theme/colors'
import { type ThemeColors } from '../../theme/types'

/**
 * Input border drawn over the resting hairline: error for an invalid field,
 * the primary accent while focused, and a muted border at rest.
 * @param theme - Active theme colors.
 * @param isFocused - Whether the input currently holds focus.
 * @param invalid - Whether the field is touched-but-empty/invalid.
 */
export const getFormFieldBorderStyle = (
  theme: ThemeColors,
  isFocused: boolean,
  invalid: boolean,
) => {
  if (invalid) return { borderColor: COLORS.error, borderWidth: 2 }

  if (isFocused) return { borderColor: theme.primary, borderWidth: 2 }

  return { borderColor: theme.textMuted, borderWidth: 1 }
}
