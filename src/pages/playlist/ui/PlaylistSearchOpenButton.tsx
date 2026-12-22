import { Ionicons } from '@expo/vector-icons'
import { useRef, useState } from 'react'
import { Platform, StyleSheet, View, type ViewInstance } from 'react-native'
import { useIsKeyboardFocus } from 'shared/lib/focus-visibility'
import {
  useFocusTarget,
  useHeaderFocusEscapeTargets,
  usePageSearchFocusTarget,
} from 'shared/lib/list-navigation'
import { useListFocusTargetId, webNoFocusOutlineStyle } from 'shared/ui'
import { PressableButton } from 'shared/ui/pressable-button'
import { RADIUSES, useTheme } from 'shared/ui/theme'
import { getSearchPillTopOffset, SEARCH_PILL_HEIGHT } from '../lib/searchPillStretch'

const OPEN_SEARCH_LABEL = 'Открыть поиск'
const MAGNIFIER_SIZE = 24
const FOCUS_RING_WIDTH = 2

/**
 * Keyboard and D-pad entry to the in-flow search pill, sitting invisibly in the
 * pill's slot while the field is collapsed. While collapsed it is the page's
 * `pageSearch` D-pad target (the revealed pill's field takes that slot);
 * transparent until keyboard focus.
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
  const buttonRef = useRef<ViewInstance>(null)
  const setButtonRef = usePageSearchFocusTarget(!isVisible, buttonRef)
  const pageActionTarget = useFocusTarget('pageAction')
  const listFocusTargetId = useListFocusTargetId()
  const pageDownTarget = pageActionTarget ?? listFocusTargetId
  const headerTargets = useHeaderFocusEscapeTargets()
  const isKeyboardFocus = useIsKeyboardFocus()
  const isShown = isFocused && isKeyboardFocus

  return (
    <PressableButton
      ref={setButtonRef}
      focusable={!isVisible}
      onPress={onOpenSearch}
      nextFocusDown={pageDownTarget}
      nextFocusUp={headerTargets.up}
      onBlur={() => setIsFocused(false)}
      nextFocusLeft={headerTargets.left}
      nextFocusRight={headerTargets.right}
      tabIndex={isVisible ? -1 : undefined}
      accessibilityLabel={OPEN_SEARCH_LABEL}
      onFocus={() => {
        setIsFocused(true)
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
