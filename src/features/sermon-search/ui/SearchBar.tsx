import { useAtom } from '@reatom/npm-react'
import { Platform, TextInput, View } from 'react-native'
import { useEscapeKey } from 'shared/lib/escape-key'
import { usePageSearchFocusTarget } from 'shared/lib/list-navigation'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { useTheme } from 'shared/ui/theme'
import { useSearchBarModel } from '../lib/useSearchBarModel'
import { useSearchFieldFocusTarget } from '../lib/useSearchFieldFocusTarget'
import { isSearchOpenAtom } from '../model'
import { isSearchFieldVisibleAtom } from '../model-searchField'
import { styles } from './SearchBar.styles'
import { SearchBarActions } from './SearchBarActions'
import { SearchBarSubmittedLabel } from './SearchBarSubmittedLabel'
import { SearchSuggestions } from './SearchSuggestions'

const SEARCH_PLACEHOLDER = 'Проповеди, проповедники, название книги'

// The magnifier lives in the morphing search frame as its always-mounted first
// child; this is the field content row. Suggestions float while focused unless
// the host page owns an in-flow list under the field (`showSuggestions={false}`).
export const SearchBar = ({
  contextLabel,
  isOpen,
  isSubmitted = false,
  isVisible,
  onFieldFocusTargetChange,
  onFocusChange,
  onSubmit,
  registersPageSearch = false,
  showSuggestions = true,
}: {
  contextLabel?: string
  isOpen?: boolean
  isSubmitted?: boolean
  isVisible?: boolean
  /** Reports the field's native tag for sibling controls' explicit Left routes. */
  onFieldFocusTargetChange?: (tag: number | undefined) => void
  onFocusChange?: (isFocused: boolean) => void
  onSubmit?: () => void
  /** Android D-pad: register this visible field as the page's `pageSearch` target. */
  registersPageSearch?: boolean
  showSuggestions?: boolean
}) => {
  const { currentTheme } = useTheme()
  const [isOpenAtom] = useAtom(isSearchOpenAtom)
  const [isVisibleAtom] = useAtom(isSearchFieldVisibleAtom)
  // Hidden fields stay mounted; RNW would keep their descendants in the tab order.
  const isFieldVisible = isVisible ?? isVisibleAtom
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
  } = useSearchBarModel(isOpen ?? isOpenAtom, isFieldVisible, isSubmitted, onFocusChange)
  const setInputRef = usePageSearchFocusTarget(registersPageSearch && isFieldVisible, inputRef)
  const { fieldFocusTarget, setFieldRef } = useSearchFieldFocusTarget(
    setInputRef,
    onFieldFocusTargetChange,
  )

  // Esc goes through the shared escape stack (document capture, focus or blur).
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
          ref={setFieldRef}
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
          tabIndex={isFieldVisible ? undefined : -1}
          placeholderTextColor={currentTheme.textMuted}
          // The forced select-all range is released the moment the input
          // reports any selection change (programmatic echo or user tap), so a
          // later tap places the caret instead of re-selecting everything.
          onSelectionChange={selectionControl.handleSelectionChange}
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
      <SearchBarActions
        focusable={isFieldVisible}
        onClear={handleClearQuery}
        isQueryEmpty={isQueryEmpty}
        leftFocusTarget={fieldFocusTarget}
        isListening={voiceInput.isListening}
        isUnavailable={voiceInput.isUnavailable}
        onStartListening={voiceInput.startListening}
        setActionRef={selectionControl.setRightActionRef}
      />
      {showSuggestions && isFocused && !hasSelectedSuggestion && (
        <SearchSuggestions
          query={inputValue}
          onSelect={suggestion => handleSelectSuggestion(suggestion.value)}
        />
      )}
    </View>
  )
}
