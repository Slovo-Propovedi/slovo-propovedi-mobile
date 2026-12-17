import { Ionicons } from '@expo/vector-icons'
import { useAction, useAtom } from '@reatom/npm-react'
import { usePathname } from 'expo-router'
import { useCallback, useState } from 'react'
import { Keyboard, Platform, View } from 'react-native'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import { SearchBar, searchQueryAtom, typeSearchInput } from 'features/sermon-search'
import { isSearchRoutePath } from 'features/sermon-search/@x/barMorph'
import { useMorphClock } from 'shared/lib/hooks/useMorphClock'
import { FocusRing, GlassSurface } from 'shared/ui'
import {
  setBarCollapsed,
  TAB_BAR_ISLAND_HEIGHT_EXPANDED,
  WIDE_TAB_ISLAND_HEIGHT,
} from 'shared/ui/layout'
import { INDENTS, RADIUSES, useTheme } from 'shared/ui/theme'
import { RESULTS_TRANSITION_DURATION_MS } from '../lib/resultsTransition'
import { useWebSearchFocus } from '../lib/useWebSearchFocus'
import { SearchFieldCancelButton } from './SearchFieldCancelButton'
import { styles } from './SearchPageFieldSlot.styles'

const MAGNIFIER_SIZE = 24

/**
 * The glass field with its leading magnifier and — in the compact layout only —
 * a pinned cancel circle sharing one morph clock with the field margin. Wide
 * clears through the SearchBar's inline chip: no external circle, no reserve.
 * @param root0 - Component props.
 * @param root0.contextLabel - Scope name shown in the submitted display swap.
 * @param root0.isInline - Whether a scope pill sits beside the field (wide layout).
 * @param root0.fieldFocusTarget - Native tag of the input for the cancel Left route.
 * @param root0.isSubmitted - Whether the field shows the committed-query pose.
 * @param root0.nextFocusDown - Explicit D-pad Down target of the field action.
 * @param root0.onFieldFocusTargetChange - Reports the field tag upward for siblings.
 * @param root0.onFocusChange - Reports focus transitions to the page owner.
 * @param root0.onSubmit - Keyboard search-key handler owned by the page.
 * @returns The field slot row.
 */
export const SearchPageFieldSlot = ({
  contextLabel,
  fieldFocusTarget,
  isInline,
  isSubmitted = false,
  nextFocusDown,
  onFieldFocusTargetChange,
  onFocusChange,
  onSubmit,
}: {
  contextLabel?: string
  fieldFocusTarget?: number
  isInline: boolean
  isSubmitted?: boolean
  nextFocusDown?: number
  onFieldFocusTargetChange?: (tag: number | undefined) => void
  onFocusChange?: (isFocused: boolean) => void
  onSubmit?: () => void
}) => {
  const { currentTheme, isLight } = useTheme()
  const pathname = usePathname()
  const isSearchPage = pathname === '/search'
  const applyBarCollapsed = useAction(setBarCollapsed)
  const typeQuery = useAction(typeSearchInput)
  const reportWebFocus = useWebSearchFocus()
  const [query] = useAtom(searchQueryAtom)
  const [isFocused, setIsFocused] = useState(false)
  const isCancelActive = isFocused || query.trim().length > 0
  const cancelProgress = useMorphClock(isCancelActive, RESULTS_TRANSITION_DURATION_MS)
  const fieldHeight = isInline ? WIDE_TAB_ISLAND_HEIGHT : TAB_BAR_ISLAND_HEIGHT_EXPANDED
  // Wide clears via the inline chip: no circle and a static 0 reserve.
  const cancelSlotSpace = isInline ? 0 : INDENTS.low + fieldHeight
  const fieldStyle = useAnimatedStyle(() => ({
    marginRight: cancelSlotSpace * cancelProgress.value,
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
    <View style={[styles.wrapper, isInline ? styles.wrapperInline : styles.wrapperPage]}>
      <Animated.View style={[styles.field, { height: fieldHeight }, fieldStyle]}>
        {/* The page field is INSIDE the page's Android blur target: real glass
            would blur itself and recurse HWUI into a stack overflow. */}
        <GlassSurface isLight={isLight} blurTarget={null} radius={RADIUSES.round} />
        <Ionicons name='search' size={MAGNIFIER_SIZE} color={currentTheme.textMuted} />
        <SearchBar
          isVisible
          onSubmit={onSubmit}
          // The page renders its own in-flow suggestion list under the field.
          showSuggestions={false}
          isSubmitted={isSubmitted}
          contextLabel={contextLabel}
          nextFocusDown={nextFocusDown}
          onFocusChange={handleFocusChange}
          registersPageSearch={isSearchPage}
          isOpen={isSearchRoutePath(pathname)}
          onFieldFocusTargetChange={onFieldFocusTargetChange}
        />
        {Platform.OS === 'android' && isFocused ? <FocusRing radius={RADIUSES.round} /> : null}
      </Animated.View>
      {isInline ? null : (
        <SearchFieldCancelButton
          size={fieldHeight}
          onPress={handleCancel}
          isActive={isCancelActive}
          progress={cancelProgress}
          nextFocusLeft={fieldFocusTarget}
        />
      )}
    </View>
  )
}
