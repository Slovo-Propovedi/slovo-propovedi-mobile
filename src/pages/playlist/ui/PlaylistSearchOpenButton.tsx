import { Ionicons } from '@expo/vector-icons'
import { useEffect, useRef, useState } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { useIsKeyboardFocus } from 'shared/lib/focus-visibility'
import { isTVPlatform } from 'shared/lib/tv'
import { PressableButton } from 'shared/ui/pressable-button'
import { RADIUSES, useTheme } from 'shared/ui/theme'
import { webNoFocusOutlineStyle } from 'shared/ui/webFocusOutline'
import { getSearchPillTopOffset, SEARCH_PILL_HEIGHT } from '../lib/searchPillStretch'

const OPEN_SEARCH_LABEL = 'Открыть поиск'
const MAGNIFIER_SIZE = 24
const FOCUS_RING_WIDTH = 2

/**
 * Keyboard and D-pad entry to the in-flow search pill, sitting invisibly in the
 * pill's slot while the field is collapsed. It is in the tab order only while
 * the field is hidden; once revealed, the pill's own field is the stop. The
 * button is transparent (opacity only) until it takes keyboard focus, so a
 * keyboard or TV user sees where the focus is, then shows the magnifier and
 * the primary ring; a mouse click focuses it without painting either, and
 * touch can never reach it (the collapsed host blocks touches). On TV it
 * claims the initial screen focus once while collapsed, so the first D-pad
 * focus lands on the search slot; the claim is spent on focus or reveal and
 * never re-requested. The host scrolls with the list header, so the button is
 * reachable only while the header is in the viewport.
 * @param root0 - Component props.
 * @param root0.headerHeight - Native header height the slot starts below.
 * @param root0.isVisible - Whether the pill is revealed; the button then yields the tab stop.
 * @param root0.onOpenSearch - Reveals the pill and moves the caret into it.
 * @param root0.onSearchFocus - Reports focus so the page can scroll the search slot to the top.
 */
export const PlaylistSearchOpenButton = ({
  headerHeight,
  isVisible,
  onOpenSearch,
  onSearchFocus,
}: {
  headerHeight: number
  isVisible: boolean
  onOpenSearch: () => void
  onSearchFocus?: () => void
}) => {
  const { currentTheme } = useTheme()
  const [isFocused, setIsFocused] = useState(false)
  const [claimsInitialFocus, setClaimsInitialFocus] = useState(false)
  const hasClaimedInitialFocusRef = useRef(false)
  const isKeyboardFocus = useIsKeyboardFocus()
  const isShown = isFocused && isKeyboardFocus

  // The screen mounts before layouts settle, so the one-shot preferred focus
  // is armed after mount; this mirrors the tab bar's cold-start claim and
  // avoids re-arming when the pill closes later.
  useEffect(() => {
    if (isVisible) {
      hasClaimedInitialFocusRef.current = true
      // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks-extra/no-direct-set-state-in-use-effect -- the claim is spent once the pill opens
      setClaimsInitialFocus(false)
      return
    }
    if (hasClaimedInitialFocusRef.current || !isTVPlatform()) return
    hasClaimedInitialFocusRef.current = true
    // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect -- arm the one-shot claim after mount so requestFocus lands on the attached view
    setClaimsInitialFocus(true)
  }, [isVisible])

  return (
    <PressableButton
      focusable={!isVisible}
      onPress={onOpenSearch}
      onBlur={() => setIsFocused(false)}
      tabIndex={isVisible ? -1 : undefined}
      accessibilityLabel={OPEN_SEARCH_LABEL}
      hasTVPreferredFocus={claimsInitialFocus}
      onFocus={() => {
        setIsFocused(true)
        setClaimsInitialFocus(false)
        onSearchFocus?.()
      }}
      style={[
        styles.button,
        { top: getSearchPillTopOffset(headerHeight) },
        Platform.OS === 'web' && webNoFocusOutlineStyle,
      ]}
    >
      <View style={[styles.content, !isShown && styles.hidden]}>
        <Ionicons name='search' size={MAGNIFIER_SIZE} color={currentTheme.primary} />
        <View style={[styles.ring, { borderColor: currentTheme.primary }]} />
      </View>
    </PressableButton>
  )
}

const styles = StyleSheet.create({
  button: {
    borderRadius: RADIUSES.round,
    height: SEARCH_PILL_HEIGHT,
    left: 0,
    position: 'absolute',
    right: 0,
  },
  content: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    opacity: 1,
  },
  // Invisible but still laid out and focusable: the slot never jumps between
  // the unfocused and the focused pose.
  hidden: { opacity: 0 },
  ring: {
    borderRadius: RADIUSES.round,
    borderWidth: FOCUS_RING_WIDTH,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
})
