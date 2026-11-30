import { useAtom, useCtx } from '@reatom/npm-react'
import { useState } from 'react'
import { searchInputRequestAtom, searchQueryAtom } from '../model'
import { searchFocusRequestAtom } from '../model-searchField'
import { useCloseSearch } from './useCloseSearch'
import { useDistinctValuesOnOpen } from './useDistinctValuesOnOpen'
import { useExternalFocusRequest } from './useExternalFocusRequest'
import { useExternalInputRequest } from './useExternalInputRequest'
import { useResetInputOnClose } from './useResetInputOnClose'
import { useSearchBarSelection } from './useSearchBarSelection'
import { useSearchInputFocus } from './useSearchInputFocus'
import { useVoiceInput } from './useVoiceInput'

/**
 * Owns the input state and side effects: local text, external typing, focus
 * reporting, voice input and the clear/close semantics (⊗ and Escape).
 * @param isSearchOpen - Session open flag: the page field derives it from the search route, the retired bottom pill reads the atom.
 * @param isSearchFieldVisible - Field-on-screen flag: always true for the page field.
 * @param onFocusChange - Reports focus transitions to the field owner.
 */
export const useSearchBarModel = (
  isSearchOpen: boolean,
  isSearchFieldVisible: boolean,
  onFocusChange?: (isFocused: boolean) => void,
) => {
  const ctx = useCtx()
  const [, setQuery] = useAtom(searchQueryAtom)
  // Local state drives the input so async re-renders (spinner flips, results
  // landing) can never push a stale query back. Seeded from the atom at mount.
  const [inputValue, setInputValue] = useState(() => ctx.get(searchQueryAtom))
  const { clearSelection, selectAll, selection } = useSearchBarSelection()
  const [isFocused, setIsFocused] = useState(false)
  const [hasSelectedSuggestion, setHasSelectedSuggestion] = useState(false)
  const [inputRequest] = useAtom(searchInputRequestAtom)
  const [focusRequest] = useAtom(searchFocusRequestAtom)
  const inputRef = useSearchInputFocus(isSearchFieldVisible)
  const closeSearch = useCloseSearch()
  useDistinctValuesOnOpen(isSearchOpen)
  useExternalFocusRequest(focusRequest, inputRef, isSearchFieldVisible)

  const handleChangeText = (text: string) => {
    clearSelection()
    setInputValue(text)
    setQuery(text)
    setHasSelectedSuggestion(false)
  }

  const voiceInput = useVoiceInput({
    onTranscript: text => {
      handleChangeText(text)
      inputRef.current?.focus()
    },
  })

  // Closing clears the local field too, so a reopen starts empty.
  useResetInputOnClose(isSearchOpen, () => {
    voiceInput.stopListening()
    clearSelection()
    setInputValue('')
    setHasSelectedSuggestion(false)
  })

  useExternalInputRequest({
    inputRequest,
    onApply: text => {
      // An empty request is a session reset (leaving the search route): the mic
      // may still be live behind the cleared field.
      if (text === '') voiceInput.stopListening()
      clearSelection()
      setInputValue(text)
      setHasSelectedSuggestion(false)
    },
  })

  const handleSelectSuggestion = (value: string) => {
    clearSelection()
    setInputValue(value)
    setQuery(value)
    setHasSelectedSuggestion(true)
  }

  const handleClearQuery = () => {
    // The mic may still be live behind an empty-then-cleared field.
    voiceInput.stopListening()
    clearSelection()
    setInputValue('')
    setHasSelectedSuggestion(false)
    setQuery('')
    // The ⊗ sits inside the pill: pressing it must not hand focus away.
    inputRef.current?.focus()
  }

  // Non-empty clears in place; empty closes the whole search (✕ and Escape path).
  const handleClear = () => {
    if (inputValue.length > 0) {
      handleClearQuery()
      return
    }

    voiceInput.stopListening()
    inputRef.current?.blur()
    closeSearch()
  }

  const handleFocusChange = (focused: boolean) => {
    // Blurring ends the voice session; focusing a non-empty field selects the
    // whole query so typing replaces it in one stroke.
    if (!focused) {
      voiceInput.stopListening()
      clearSelection()
    } else if (inputValue.length > 0) selectAll(inputValue.length)
    setIsFocused(focused)
    onFocusChange?.(focused)
  }

  return {
    handleChangeText,
    handleClear,
    handleClearQuery,
    handleFocusChange,
    handleSelectSuggestion,
    hasSelectedSuggestion,
    inputRef,
    inputValue,
    isFocused,
    isSearchOpen,
    selection,
    voiceInput,
  }
}
