import { Ionicons } from '@expo/vector-icons'
import { useAtom } from '@reatom/npm-react'
import { useEffect, useRef, useState } from 'react'
import { Platform, StyleSheet, TextInput, type TextInputInstance, View } from 'react-native'
import { SearchBarClearButton, SearchBarMicButton, useVoiceInput } from 'features/sermon-search'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { GlassPill } from 'shared/ui'
import { useKeyboardLiftSuppression } from 'shared/ui/layout'
import { FONT_SIZES, INDENTS, RADIUSES, useTheme } from 'shared/ui/theme'
import { SEARCH_PILL_HEIGHT } from '../lib/searchPillStretch'
import { playlistSearchQueryAtom } from '../model'

const PLACEHOLDER = 'Поиск'
const SEARCH_LABEL = 'Поиск в плейлисте'
const MAGNIFIER_SIZE = 24

/**
 * The playlist's in-place search field: the search tab's glass slot with a
 * leading magnifier, the same field tokens, a mic while idle and a clear chip
 * once typed. It writes the page-local query atom only — the global search
 * session (`searchQueryAtom`, `isSearchOpenAtom`) is never touched.
 * @param root0 - Component props.
 * @param root0.isVisible - Whether the pill is on screen; a hidden pill blurs.
 */
export const PlaylistSearchPill = ({ isVisible }: { isVisible: boolean }) => {
  const { currentTheme, isLight } = useTheme()
  const [query, setQuery] = useAtom(playlistSearchQueryAtom)
  const [isFocused, setIsFocused] = useState(false)
  const inputRef = useRef<TextInputInstance>(null)
  // Same rule as the search page: while the user types here, the tab-bar and
  // mini-player islands stay UNDER the keyboard instead of rising above it.
  // A hidden pill has no keyboard, so visibility gates the claim as well.
  useKeyboardLiftSuppression('playlist-search', isFocused && isVisible)
  const voiceInput = useVoiceInput({
    onTranscript: text => {
      setQuery(text)
      inputRef.current?.focus()
    },
  })

  useEffect(() => {
    if (isVisible) return

    voiceInput.stopListening()
    inputRef.current?.blur()
    // `stopListening` is rebuilt by the feature hook on every render; only the
    // visibility transition should run this side effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stopListening identity is not stable, the effect is keyed to visibility
  }, [isVisible])

  const handleClear = () => {
    voiceInput.stopListening()
    setQuery('')
    inputRef.current?.focus()
  }

  const isQueryEmpty = query.length === 0

  return (
    <GlassPill shape='capsule' isLight={isLight} blurTarget={null} style={styles.field}>
      {/* Same glass recipe as the tab-bar islands and the mini player
          (`GlassPill`, theme-tinted capsule). `blurTarget={null}` only opts
          out of the page's own Android blur target: a native blur of the page
          that contains this field would recurse (same reason the search page
          field and the playlist hero buttons do it). The glass stretches over
          the animated host height, so the capsule itself grows from zero; the
          fixed-height row stays top-anchored and is clipped while it grows. */}
      <View style={styles.content}>
        <Ionicons name='search' size={MAGNIFIER_SIZE} color={currentTheme.text} />
        <TextInput
          value={query}
          ref={inputRef}
          autoCorrect={false}
          autoCapitalize='none'
          returnKeyType='search'
          onChangeText={setQuery}
          placeholder={PLACEHOLDER}
          maxLength={INPUT_LIMITS.search}
          accessibilityLabel={SEARCH_LABEL}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholderTextColor={currentTheme.textMuted}
          style={[
            styles.input,
            Platform.OS === 'web' && styles.webInputOutline,
            { color: currentTheme.text },
          ]}
        />
        {isQueryEmpty ? (
          <SearchBarMicButton
            onPress={voiceInput.startListening}
            isListening={voiceInput.isListening}
            isUnavailable={voiceInput.isUnavailable}
          />
        ) : (
          <SearchBarClearButton onPress={handleClear} />
        )}
      </View>
    </GlassPill>
  )
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.lowest,
    height: SEARCH_PILL_HEIGHT,
    paddingLeft: INDENTS.middle,
  },
  field: {
    height: '100%',
    overflow: 'hidden',
  },
  input: {
    borderRadius: RADIUSES.middle,
    flex: 1,
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    lineHeight: FONT_SIZES.lg + INDENTS.lowest,
    minWidth: 0,
    paddingHorizontal: INDENTS.lowest,
    paddingVertical: 0,
    textAlignVertical: 'center',
  },
  webInputOutline: {
    outlineColor: 'transparent',
    outlineWidth: 0,
  },
})
