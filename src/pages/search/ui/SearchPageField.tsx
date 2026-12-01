import { Ionicons } from '@expo/vector-icons'
import { useAction, useAtom } from '@reatom/npm-react'
import { usePathname } from 'expo-router'
import { useCallback, useState } from 'react'
import { Keyboard, StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import { SearchBar, searchQueryAtom, typeSearchInput } from 'features/sermon-search'
import { isSearchRoutePath } from 'features/sermon-search/@x/barMorph'
import { useMorphClock } from 'shared/lib/hooks/useMorphClock'
import { GlassSurface } from 'shared/ui'
import { setBarCollapsed, TAB_BAR_ISLAND_HEIGHT_EXPANDED } from 'shared/ui/layout'
import { INDENTS, RADIUSES, useTheme } from 'shared/ui/theme'
import { RESULTS_TRANSITION_DURATION_MS } from '../lib/resultsTransition'
import { useWebSearchFocus } from '../lib/useWebSearchFocus'
import { SearchFieldCancelButton } from './SearchFieldCancelButton'

const MAGNIFIER_SIZE = 24
// The field and its cancel circle match the expanded tab-bar island height.
const SEARCH_FIELD_HEIGHT = TAB_BAR_ISLAND_HEIGHT_EXPANDED
// The slot owns the circle plus its leading gap; the field's right margin
// animates this reserve while the pinned circle fades.
const CANCEL_SLOT_SPACE = INDENTS.low + TAB_BAR_ISLAND_HEIGHT_EXPANDED

/**
 * The page-hosted search field: the same `SearchBar` row the bottom pill used,
 * framed as a round glass input at the top of the page. Focusing it expands the
 * floating bar even when a previous scroll collapsed it; scrolling afterwards
 * collapses it again, because the search route no longer suspends the driver.
 * The glass cancel circle sits to its right and appears while the field is
 * focused or holds text — in the submitted pose the field is blurred but the
 * query is still there, so the circle stays reachable. Field margin and circle
 * opacity share one morph clock, so the growing edge slides over the fading button.
 * @param root0 - Component props.
 * @param root0.contextLabel - Scope name shown in the submitted display swap.
 * @param root0.isSubmitted - Whether the field shows the committed-query pose.
 * @param root0.onFocusChange - Reports focus transitions to the page owner.
 * @param root0.onSubmit - Keyboard search-key handler owned by the page.
 * @returns The glass field row with its leading magnifier and cancel circle.
 */
export const SearchPageField = ({
  contextLabel,
  isSubmitted = false,
  onFocusChange,
  onSubmit,
}: {
  contextLabel?: string
  isSubmitted?: boolean
  onFocusChange?: (isFocused: boolean) => void
  onSubmit?: () => void
}) => {
  const { currentTheme, isLight } = useTheme()
  const pathname = usePathname()
  const applyBarCollapsed = useAction(setBarCollapsed)
  const typeQuery = useAction(typeSearchInput)
  const reportWebFocus = useWebSearchFocus()
  const [query] = useAtom(searchQueryAtom)
  const [isFocused, setIsFocused] = useState(false)
  const isCancelActive = isFocused || query.trim().length > 0
  const cancelProgress = useMorphClock(isCancelActive, RESULTS_TRANSITION_DURATION_MS)
  const fieldStyle = useAnimatedStyle(() => ({
    marginRight: CANCEL_SLOT_SPACE * cancelProgress.value,
  }))

  const handleFocusChange = useCallback(
    (focused: boolean) => {
      setIsFocused(focused)
      onFocusChange?.(focused)
      reportWebFocus(focused)
      if (!focused) return

      applyBarCollapsed(false)
    },
    [applyBarCollapsed, onFocusChange, reportWebFocus],
  )

  const handleCancel = useCallback(() => {
    typeQuery('')
    Keyboard.dismiss()
  }, [typeQuery])

  return (
    <View style={styles.row}>
      <Animated.View style={[styles.field, fieldStyle]}>
        {/* The page field is rendered INSIDE the page's own Android blur target
            (`BlurBackdrop`): real page glass would blur itself and recurse HWUI
            into a stack overflow. Nothing scrolls under this flat slab anyway,
            so tint + rim + sheen carry the depth. */}
        <GlassSurface isLight={isLight} blurTarget={null} radius={RADIUSES.round} />
        <Ionicons name='search' size={MAGNIFIER_SIZE} color={currentTheme.textMuted} />
        <SearchBar
          isVisible
          onSubmit={onSubmit}
          // The page renders its own in-flow suggestion list under the field.
          showSuggestions={false}
          isSubmitted={isSubmitted}
          contextLabel={contextLabel}
          onFocusChange={handleFocusChange}
          isOpen={isSearchRoutePath(pathname)}
        />
      </Animated.View>
      <SearchFieldCancelButton
        onPress={handleCancel}
        isActive={isCancelActive}
        progress={cancelProgress}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  field: {
    alignItems: 'center',
    borderRadius: RADIUSES.round,
    flex: 1,
    flexDirection: 'row',
    gap: INDENTS.lowest,
    height: SEARCH_FIELD_HEIGHT,
    paddingLeft: INDENTS.middle,
    // The row pins the circle absolutely; the growing field must paint over the
    // fading circle instead of leaving it visible in the overlap.
    zIndex: 1,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: INDENTS.low,
    // The page gutter: the field starts at the «Поиск» title x.
    marginHorizontal: INDENTS.high,
  },
})
