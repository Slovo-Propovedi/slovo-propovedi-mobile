import { Ionicons } from '@expo/vector-icons'
import { useAtom } from '@reatom/npm-react'
import { useEffect, useRef } from 'react'
import { Platform, TextInput, type TextInputInstance, View } from 'react-native'
import {
  SearchBarClearButton,
  SearchBarMicButton,
  useSearchBarSelection,
  useVoiceInput,
} from 'features/sermon-search'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { GlassPill } from 'shared/ui'
import { useKeyboardLiftSuppression } from 'shared/ui/layout'
import { useTheme } from 'shared/ui/theme'
import { dismissSearchField } from '../lib/dismissSearchField'
import { playlistSearchFieldFocusedAtom, playlistSearchQueryAtom } from '../model'
import { styles } from './PlaylistSearchPill.styles'

const PLACEHOLDER = 'Поиск'
const SEARCH_LABEL = 'Поиск в плейлисте'
const MAGNIFIER_SIZE = 24

/**
 * The playlist's in-place search field: the search tab's glass slot with a
 * leading magnifier, the same field tokens, a mic while idle and a clear chip
 * once typed. It writes the page-local query atom only — the global search
 * session (`searchQueryAtom`, `isSearchOpenAtom`) is never touched. The focus
 * flag is page-level so the scroll worklet can dismiss the field on
 * scroll-down; a blurred field drops native focus and the keyboard.
 * @param root0 - Component props.
 * @param root0.isVisible - Whether the pill is on screen; a hidden pill blurs and leaves the tab order.
 */
export const PlaylistSearchPill = ({ isVisible }: { isVisible: boolean }) => {
  const { currentTheme, isLight } = useTheme()
  const [query, setQuery] = useAtom(playlistSearchQueryAtom)
  const [isFocused, setFocused] = useAtom(playlistSearchFieldFocusedAtom)
  // Same forced-select-all as the search page field: focusing a populated
  // field selects it once; the first selection change frees the caret.
  const selectionControl = useSearchBarSelection()
  const inputRef = useRef<TextInputInstance>(null)
  // Same rule as the search page: while the user types here, the tab-bar and
  // mini-player islands stay UNDER the keyboard instead of rising above it.
  // A hidden pill has no keyboard, so visibility gates the claim as well.
  useKeyboardLiftSuppression('playlist-search', isFocused && isVisible)
  const voiceInput = useVoiceInput({
    onTranscript: text => {
      selectionControl.clearSelection()
      setQuery(text)
      // The transcript is the finished query: drop keyboard and focus.
      dismissSearchField(inputRef.current)
      setFocused(false)
    },
  })

  // A page-driven blur (the scroll worklet flips the flag) must drop native
  // focus and the keyboard too. A native blur already left the field unfocused,
  // so the helper's guard keeps another field's keyboard intact.
  useEffect(() => {
    if (isFocused) return

    dismissSearchField(inputRef.current)
  }, [isFocused])

  useEffect(() => {
    if (isVisible) return

    voiceInput.stopListening()
    dismissSearchField(inputRef.current)
    setFocused(false)
    // `stopListening` is rebuilt by the feature hook on every render; only the
    // visibility transition should run this side effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stopListening identity is not stable, the effect is keyed to visibility
  }, [isVisible])

  const handleClear = () => {
    voiceInput.stopListening()
    selectionControl.clearSelection()
    setQuery('')
    inputRef.current?.focus()
  }

  return (
    <GlassPill shape='capsule' isLight={isLight} blurTarget={null} style={styles.field}>
      {/* Same glass recipe as the tab-bar islands; `blurTarget={null}` avoids
          blurring the Android page target this field lives in (recursive). The
          glass fills the animated host height, growing down from zero. */}
      <View style={styles.content}>
        <Ionicons name='search' size={MAGNIFIER_SIZE} color={currentTheme.text} />
        <TextInput
          value={query}
          ref={inputRef}
          autoCorrect={false}
          autoCapitalize='none'
          returnKeyType='search'
          placeholder={PLACEHOLDER}
          maxLength={INPUT_LIMITS.search}
          onBlur={() => setFocused(false)}
          accessibilityLabel={SEARCH_LABEL}
          tabIndex={isVisible ? undefined : -1}
          selection={selectionControl.selection}
          placeholderTextColor={currentTheme.textMuted}
          onSelectionChange={selectionControl.clearSelection}
          onChangeText={text => {
            selectionControl.clearSelection()
            setQuery(text)
          }}
          onFocus={() => {
            setFocused(true)
            if (query.length > 0) selectionControl.selectAll(query.length)
          }}
          style={[
            styles.input,
            Platform.OS === 'web' && styles.webInputOutline,
            { color: currentTheme.text },
          ]}
        />
        {query.length === 0 ? (
          <SearchBarMicButton
            focusable={isVisible}
            onPress={voiceInput.startListening}
            isListening={voiceInput.isListening}
            isUnavailable={voiceInput.isUnavailable}
          />
        ) : (
          <SearchBarClearButton focusable={isVisible} onPress={handleClear} />
        )}
      </View>
    </GlassPill>
  )
}
