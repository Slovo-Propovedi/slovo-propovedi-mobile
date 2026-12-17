import { type ComponentProps } from 'react'
import { Platform, TextInput, View } from 'react-native'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { type ThemeColors } from 'shared/ui/theme'
import { styles } from './SearchBar.styles'
import { SearchBarSubmittedLabel } from './SearchBarSubmittedLabel'

const SEARCH_PLACEHOLDER = 'Проповеди, проповедники, название книги'

/**
 * Editable input slot of the search bar, with the submitted display label
 * swapped over the mounted field.
 * @param props - Input state and handlers.
 * @param props.contextLabel - Scope context shown by the submitted label.
 * @param props.currentTheme - Active theme colors.
 * @param props.fieldRef - Merged ref of the input (focus target + native tag).
 * @param props.inputValue - Current visible text.
 * @param props.isFieldVisible - Whether the field may take keyboard focus.
 * @param props.onBlur - Blur handler.
 * @param props.onChangeText - Text change handler.
 * @param props.onFocus - Focus handler.
 * @param props.onSelectionChange - Selection handler.
 * @param props.onSubmitEditing - Submit handler.
 * @param props.selection - Controlled selection while the TV caret helper owns it.
 * @param props.showSubmittedLabel - Whether the input shows the submitted pose.
 * @returns The field slot row.
 */
export const SearchBarInput = ({
  contextLabel,
  currentTheme,
  fieldRef,
  inputValue,
  isFieldVisible,
  onBlur,
  onChangeText,
  onFocus,
  onSelectionChange,
  onSubmitEditing,
  selection,
  showSubmittedLabel,
}: {
  contextLabel?: string
  currentTheme: ThemeColors
  fieldRef?: ComponentProps<typeof TextInput>['ref']
  inputValue: string
  isFieldVisible: boolean
  onBlur: () => void
  onChangeText: (text: string) => void
  onFocus: () => void
  onSelectionChange?: ComponentProps<typeof TextInput>['onSelectionChange']
  onSubmitEditing: () => void
  selection: ComponentProps<typeof TextInput>['selection']
  showSubmittedLabel: boolean
}) => (
  <View style={styles.fieldSlot}>
    <TextInput
      ref={fieldRef}
      onBlur={onBlur}
      onFocus={onFocus}
      value={inputValue}
      autoCorrect={false}
      autoCapitalize='none'
      selection={selection}
      returnKeyType='search'
      onChangeText={onChangeText}
      maxLength={INPUT_LIMITS.search}
      placeholder={SEARCH_PLACEHOLDER}
      onSubmitEditing={onSubmitEditing}
      // The forced select-all range is released on any selection change, so a
      // later tap places the caret instead of re-selecting everything.
      onSelectionChange={onSelectionChange}
      accessibilityLabel={SEARCH_PLACEHOLDER}
      tabIndex={isFieldVisible ? undefined : -1}
      placeholderTextColor={currentTheme.textMuted}
      style={[
        styles.input,
        Platform.OS === 'web' && styles.webInputOutline,
        showSubmittedLabel && styles.hiddenInput,
        { color: currentTheme.text },
      ]}
    />
    {showSubmittedLabel && (
      <SearchBarSubmittedLabel query={inputValue} contextLabel={contextLabel} />
    )}
  </View>
)
