import { useAtom } from '@reatom/npm-react'
import { Platform, View } from 'react-native'
import { useEscapeKey } from 'shared/lib/escape-key'
import { usePageSearchFocusTarget } from 'shared/lib/list-navigation'
import { type PreacherPressTarget } from 'shared/routing'
import { useTheme } from 'shared/ui/theme'
import { type Suggestion } from '../lib/suggestions'
import { useSearchBarModel } from '../lib/useSearchBarModel'
import { useSearchBarSubmit } from '../lib/useSearchBarSubmit'
import { useSearchFieldFocusTarget } from '../lib/useSearchFieldFocusTarget'
import { isSearchOpenAtom } from '../model'
import { isSearchFieldVisibleAtom } from '../model-searchField'
import { styles } from './SearchBar.styles'
import { SearchBarActions } from './SearchBarActions'
import { SearchBarInput } from './SearchBarInput'
import { SearchSuggestions } from './SearchSuggestions'

// Field content row of the morphing search frame. Suggestions float while
// focused unless the host page owns an in-flow list (`showSuggestions={false}`).
export const SearchBar = ({
  contextLabel,
  isOpen,
  isSubmitted = false,
  isVisible,
  nextFocusDown,
  onFieldFocusTargetChange,
  onFocusChange,
  onPreacherPress,
  onSubmit,
  registersPageSearch = false,
  showSuggestions = true,
}: {
  contextLabel?: string
  isOpen?: boolean
  isSubmitted?: boolean
  isVisible?: boolean
  /** Explicit D-pad Down target of the field's trailing action. */
  nextFocusDown?: number
  /** Reports the field's native tag for sibling controls' explicit Left routes. */
  onFieldFocusTargetChange?: (tag: number | undefined) => void
  onFocusChange?: (isFocused: boolean) => void
  /** Opens the tapped preacher hint; without it the popup only fills the query. */
  onPreacherPress?: (target: PreacherPressTarget) => void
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
    handleSelectSuggestion: selectSuggestion,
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
  const handleSubmit = useSearchBarSubmit({ inputRef, onSubmit })
  const handleSelectSuggestion = (suggestion: Suggestion) => {
    if (suggestion.category === 'preacher' && onPreacherPress !== undefined) {
      onPreacherPress({
        identity: {
          avatar: suggestion.avatar,
          id: suggestion.id,
          name: suggestion.value,
        },
        preacher: suggestion.id,
      })
      return
    }
    selectSuggestion(suggestion.value)
  }

  return (
    <View style={styles.container} pointerEvents='box-none'>
      <SearchBarInput
        fieldRef={setFieldRef}
        inputValue={inputValue}
        contextLabel={contextLabel}
        currentTheme={currentTheme}
        onSubmitEditing={handleSubmit}
        isFieldVisible={isFieldVisible}
        onChangeText={handleChangeText}
        selection={selectionControl.selection}
        showSubmittedLabel={showSubmittedLabel}
        onBlur={() => handleFocusChange(false)}
        onFocus={() => handleFocusChange(true)}
        onSelectionChange={selectionControl.handleSelectionChange}
      />
      <SearchBarActions
        focusable={isFieldVisible}
        onClear={handleClearQuery}
        isQueryEmpty={isQueryEmpty}
        nextFocusDown={nextFocusDown}
        leftFocusTarget={fieldFocusTarget}
        isListening={voiceInput.isListening}
        isUnavailable={voiceInput.isUnavailable}
        onStartListening={voiceInput.startListening}
        setActionRef={selectionControl.setRightActionRef}
      />
      {showSuggestions && isFocused && !hasSelectedSuggestion && (
        <SearchSuggestions query={inputValue} onSelect={handleSelectSuggestion} />
      )}
    </View>
  )
}
