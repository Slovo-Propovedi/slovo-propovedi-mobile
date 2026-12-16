import { useAtom } from '@reatom/npm-react'
import { type MutableRefObject, useRef } from 'react'
import { type TextInputInstance } from 'react-native'
import { useSearchBarSelection, useVoiceInput } from 'features/sermon-search'
import { usePageSearchFocusTarget } from 'shared/lib/list-navigation'
import { useKeyboardLiftSuppression } from 'shared/ui/layout'
import { playlistSearchFieldFocusedAtom, playlistSearchQueryAtom } from '../model'
import { dismissSearchField } from './dismissSearchField'
import { useSearchFieldVisibility } from './useSearchFieldVisibility'

/**
 * State and focus wiring of the playlist's in-place search pill: the
 * page-local query, the revealed-pill focus flag, the voice session, the D-pad
 * `pageSearch` registration and the field visibility effects.
 * @param root0 - Hook parameters.
 * @param root0.focusOnRevealRef - One-shot caret request set before an imperative reveal.
 * @param root0.isVisible - Whether the pill is revealed and interactive.
 */
export const usePlaylistSearchPillModel = ({
  focusOnRevealRef,
  isVisible,
}: {
  focusOnRevealRef?: MutableRefObject<boolean>
  isVisible: boolean
}) => {
  const [query, setQuery] = useAtom(playlistSearchQueryAtom)
  const [isFocused, setFocused] = useAtom(playlistSearchFieldFocusedAtom)
  const selectionControl = useSearchBarSelection({ isFocused, textLength: query.length })
  const inputRef = useRef<TextInputInstance>(null)
  const setInputRef = usePageSearchFocusTarget(isVisible, inputRef)
  // While the user types here, the tab-bar and mini-player islands stay under
  // the keyboard instead of rising above it; a hidden pill has no keyboard.
  useKeyboardLiftSuppression('playlist-search', isFocused && isVisible)
  const voiceInput = useVoiceInput({
    onTranscript: text => {
      selectionControl.clearSelection()
      setQuery(text)
      dismissSearchField(inputRef.current)
      setFocused(false)
    },
  })
  useSearchFieldVisibility({
    focusOnRevealRef,
    inputRef,
    isFocused,
    isVisible,
    setFocused,
    stopListening: voiceInput.stopListening,
  })
  const handleClear = () => {
    voiceInput.stopListening()
    selectionControl.clearSelection()
    setQuery('')
    inputRef.current?.focus()
  }

  return {
    handleClear,
    inputRef,
    isFocused,
    query,
    selectionControl,
    setFocused,
    setInputRef,
    setQuery,
    voiceInput,
  }
}
