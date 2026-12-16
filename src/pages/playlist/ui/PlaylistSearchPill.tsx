import { Ionicons } from '@expo/vector-icons'
import { type MutableRefObject } from 'react'
import { Platform, TextInput, View } from 'react-native'
import { SearchBarClearButton, SearchBarMicButton } from 'features/sermon-search'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { FocusRing, GlassPill } from 'shared/ui'
import { RADIUSES, useTheme } from 'shared/ui/theme'
import { usePlaylistSearchPillModel } from '../lib/usePlaylistSearchPillModel'
import { styles } from './PlaylistSearchPill.styles'

const PLACEHOLDER = 'Поиск'
const SEARCH_LABEL = 'Поиск в плейлисте'
const MAGNIFIER_SIZE = 24

/**
 * The playlist's in-place search field: the search tab's glass slot with a
 * leading magnifier, the same field tokens, a mic while idle and a clear chip
 * once typed. It writes the page-local query atom only — the global search
 * session is never touched. On Android it draws the focus ring around the pill
 * and joins the page focus chain as its visible `pageSearch` target; the focus
 * flag is page-level so the scroll worklet can dismiss the field on scroll-down.
 * @param root0 - Component props.
 * @param root0.focusOnRevealRef - One-shot caret request set before an imperative reveal.
 * @param root0.isVisible - Whether the pill is on screen; a hidden pill blurs and leaves the tab order.
 */
export const PlaylistSearchPill = ({
  focusOnRevealRef,
  isVisible,
}: {
  focusOnRevealRef?: MutableRefObject<boolean>
  isVisible: boolean
}) => {
  const { currentTheme, isLight } = useTheme()
  const {
    handleClear,
    isFocused,
    query,
    selectionControl,
    setFocused,
    setInputRef,
    setQuery,
    voiceInput,
  } = usePlaylistSearchPillModel({ focusOnRevealRef, isVisible })

  return (
    <GlassPill shape='capsule' isLight={isLight} blurTarget={null} style={styles.field}>
      {/* Same glass recipe as the tab-bar islands; `blurTarget={null}` avoids
          blurring the Android page target this field lives in (recursive). The
          glass fills the animated host height, growing down from zero. */}
      <View style={styles.content}>
        <Ionicons name='search' size={MAGNIFIER_SIZE} color={currentTheme.text} />
        <TextInput
          value={query}
          ref={setInputRef}
          autoCorrect={false}
          autoCapitalize='none'
          focusable={isVisible}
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
      {Platform.OS === 'android' && isFocused ? <FocusRing radius={RADIUSES.round} /> : null}
    </GlassPill>
  )
}
