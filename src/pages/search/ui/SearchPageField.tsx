import { Ionicons } from '@expo/vector-icons'
import { useAction } from '@reatom/npm-react'
import { usePathname } from 'expo-router'
import { useCallback, useState } from 'react'
import { Keyboard, StyleSheet, View } from 'react-native'
import { SearchBar, typeSearchInput } from 'features/sermon-search'
import { isSearchRoutePath } from 'features/sermon-search/@x/barMorph'
import { GlassSurface } from 'shared/ui'
import { setBarCollapsed } from 'shared/ui/layout'
import { INDENTS, MIN_TOUCH_TARGET, RADIUSES, useTheme } from 'shared/ui/theme'
import { SearchFieldCancelButton } from './SearchFieldCancelButton'

const MAGNIFIER_SIZE = 20

/**
 * The page-hosted search field: the same `SearchBar` row the bottom pill used,
 * framed as a round glass input at the top of the page. Focusing it expands the
 * floating bar even when a previous scroll collapsed it; scrolling afterwards
 * collapses it again, because the search route no longer suspends the driver.
 * The glass cancel circle sits to its right and only appears while focused.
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
  const [isFocused, setIsFocused] = useState(false)

  const handleFocusChange = useCallback(
    (focused: boolean) => {
      setIsFocused(focused)
      onFocusChange?.(focused)
      if (!focused) return

      applyBarCollapsed(false)
    },
    [applyBarCollapsed, onFocusChange],
  )

  const handleCancel = useCallback(() => {
    typeQuery('')
    Keyboard.dismiss()
  }, [typeQuery])

  return (
    <View style={styles.row}>
      <View style={styles.field}>
        <GlassSurface isLight={isLight} radius={RADIUSES.round} />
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
      </View>
      <SearchFieldCancelButton isActive={isFocused} onPress={handleCancel} />
    </View>
  )
}

const styles = StyleSheet.create({
  field: {
    alignItems: 'center',
    borderRadius: RADIUSES.round,
    flex: 1,
    flexDirection: 'row',
    gap: INDENTS.low,
    height: MIN_TOUCH_TARGET,
    paddingLeft: INDENTS.middle,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.low,
    marginBottom: INDENTS.low,
    marginHorizontal: INDENTS.medium,
  },
})
