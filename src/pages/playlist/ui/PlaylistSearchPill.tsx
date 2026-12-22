import { Ionicons } from '@expo/vector-icons'
import { type MutableRefObject, useEffect, useRef, useState } from 'react'
import { Platform, TextInput, View } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { SearchBarActions } from 'features/sermon-search'
import { isTVPlatform } from 'shared/lib/tv'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { FocusRing, GlassPill, webNoFocusOutlineStyle } from 'shared/ui'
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
 * @param root0.onSearchFocus - Reports TV field focus so the page can scroll the search slot to the top.
 */
export const PlaylistSearchPill = ({
  focusOnRevealRef,
  isVisible,
  onSearchFocus,
}: {
  focusOnRevealRef?: MutableRefObject<boolean>
  isVisible: boolean
  onSearchFocus?: () => void
}) => {
  const { currentTheme, isLight } = useTheme()
  const [claimsInitialFocus, setClaimsInitialFocus] = useState(false)
  const hasClaimedInitialFocusRef = useRef(false)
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

  // TV has no touch entry, so the permanently visible field takes the initial
  // screen focus itself; the claim is armed after mount (layouts settle) and
  // spent on the first focus, never re-armed when the field hides and returns.
  useEffect(() => {
    if (!isVisible || hasClaimedInitialFocusRef.current || !isTVPlatform()) return
    hasClaimedInitialFocusRef.current = true
    // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect -- arm the one-shot claim after mount so requestFocus lands on the attached input
    setClaimsInitialFocus(true)
  }, [isVisible])

  return (
    <OnboardingTarget
      style={styles.fieldTarget}
      id={isVisible ? 'playlist.search-field' : undefined}
    >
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
            hasTVPreferredFocus={claimsInitialFocus}
            placeholderTextColor={currentTheme.textMuted}
            onSelectionChange={selectionControl.handleSelectionChange}
            onChangeText={text => {
              selectionControl.clearSelection()
              setQuery(text)
            }}
            style={[
              styles.input,
              Platform.OS === 'web' && webNoFocusOutlineStyle,
              { color: currentTheme.text },
            ]}
            onFocus={() => {
              setFocused(true)
              setClaimsInitialFocus(false)
              if (isTVPlatform()) onSearchFocus?.()
              if (query.length > 0) selectionControl.selectAll(query.length)
            }}
          />
          <SearchBarActions
            focusable={isVisible}
            onClear={handleClear}
            isQueryEmpty={query.length === 0}
            isListening={voiceInput.isListening}
            isUnavailable={voiceInput.isUnavailable}
            onStartListening={voiceInput.startListening}
            setActionRef={selectionControl.setRightActionRef}
          />
        </View>
        {Platform.OS !== 'ios' && isFocused ? <FocusRing radius={RADIUSES.round} /> : null}
      </GlassPill>
    </OnboardingTarget>
  )
}
