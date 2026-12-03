import { useAtom } from '@reatom/npm-react'
import { Platform, TextInput, View } from 'react-native'
import { useEscapeKey } from 'shared/lib/escape-key'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { useTheme } from 'shared/ui/theme'
import { useSearchBarModel } from '../lib/useSearchBarModel'
import { isSearchOpenAtom } from '../model'
import { isSearchFieldVisibleAtom } from '../model-searchField'
import { styles } from './SearchBar.styles'
import { SearchBarClearButton } from './SearchBarClearButton'
import { SearchBarMicButton } from './SearchBarMicButton'
import { SearchBarSubmittedLabel } from './SearchBarSubmittedLabel'
import { SearchSuggestions } from './SearchSuggestions'

const SEARCH_PLACEHOLDER = 'Проповеди, проповедники, название книги'

// The magnifier lives in the morphing search frame as its always-mounted first
// child; this component is only the field's content row. Suggestions render as
// the floating dropdown while the field is focused, unless the host page owns
// an in-flow list under the field (`showSuggestions={false}`).
export const SearchBar = ({
  contextLabel,
  isOpen,
  isSubmitted = false,
  isVisible,
  onFocusChange,
  onSubmit,
  showSuggestions = true,
}: {
  contextLabel?: string
  isOpen?: boolean
  isSubmitted?: boolean
  isVisible?: boolean
  onFocusChange?: (isFocused: boolean) => void
  onSubmit?: () => void
  showSuggestions?: boolean
}) => {
  const { currentTheme } = useTheme()
  const [isOpenAtom] = useAtom(isSearchOpenAtom)
  const [isVisibleAtom] = useAtom(isSearchFieldVisibleAtom)
  const {
    handleChangeText,
    handleClearQuery,
    handleEscapeBlur,
    handleFocusChange,
    handleSelectSuggestion,
    hasSelectedSuggestion,
    inputRef,
    inputValue,
    isFocused,
    isSearchOpen,
    selectionControl,
    voiceInput,
  } = useSearchBarModel(
    isOpen ?? isOpenAtom,
    isVisible ?? isVisibleAtom,
    isSubmitted,
    onFocusChange,
  )

  // Esc goes through the shared escape stack: its capture listener on document
  // sees the event before the focused input, so one path covers focus and blur.
  useEscapeKey({
    enabled: Platform.OS === 'web' && isSearchOpen,
    onEscape: handleEscapeBlur,
  })

  const isQueryEmpty = inputValue.length === 0
  const showSubmittedLabel = isSubmitted && !isFocused

  return (
    <View style={styles.container} pointerEvents='box-none'>
      <View style={styles.fieldSlot}>
        <TextInput
          ref={inputRef}
          value={inputValue}
          autoCorrect={false}
          autoCapitalize='none'
          returnKeyType='search'
          onSubmitEditing={onSubmit}
          maxLength={INPUT_LIMITS.search}
          onChangeText={handleChangeText}
          placeholder={SEARCH_PLACEHOLDER}
          selection={selectionControl.selection}
          onBlur={() => handleFocusChange(false)}
          onFocus={() => handleFocusChange(true)}
          accessibilityLabel={SEARCH_PLACEHOLDER}
          placeholderTextColor={currentTheme.textMuted}
          // The forced select-all range is released the moment the input
          // reports any selection change (programmatic echo or user tap), so a
          // later tap places the caret instead of re-selecting everything.
          onSelectionChange={selectionControl.clearSelection}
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
      {isQueryEmpty && (
        <SearchBarMicButton
          onPress={voiceInput.startListening}
          isListening={voiceInput.isListening}
          isUnavailable={voiceInput.isUnavailable}
        />
      )}
      {!isQueryEmpty && <SearchBarClearButton onPress={handleClearQuery} />}
      {showSuggestions && isFocused && !hasSelectedSuggestion && (
        <SearchSuggestions
          query={inputValue}
          onSelect={suggestion => handleSelectSuggestion(suggestion.value)}
        />
      )}
    </View>
  )
}
