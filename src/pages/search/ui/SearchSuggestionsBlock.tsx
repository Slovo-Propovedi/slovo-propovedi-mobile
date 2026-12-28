import { useAction } from '@reatom/npm-react'
import { useState } from 'react'
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import { SearchSuggestions, typeSearchInput } from 'features/sermon-search'
import { useMorphClock } from 'shared/lib/hooks/useMorphClock'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { type PreacherPressTarget } from 'shared/routing'
import { RESULTS_TRANSITION_DURATION_MS } from '../lib/resultsTransition'

/**
 * The in-flow suggestion list under the page field. Selecting a suggestion only
 * fills the query: navigation stays with the results, the field keeps focus and
 * the keyboard stays up.
 *
 * The block stays mounted and collapses by height when the field blurs instead
 * of unmounting: a drag that dismisses the keyboard must not make the results
 * below jump for a gesture that is still in flight. Its content is measured by
 * an absolutely positioned layer, so the clipping slot height never constrains
 * the list's natural height.
 * @param root0 - Suggestion block props.
 * @param root0.getRowFocus - Roving focus gate factory of the suggestion rows.
 * @param root0.isVisible - Whether the block is expanded on an unsubmitted query.
 * @param root0.onPreacherPress - Opens the tapped preacher hint by uuid.
 * @param root0.query - The live query the suggestions match against.
 * @param root0.rowGutter - Horizontal gutter matching the results rows.
 * @returns The collapsible in-flow suggestion list.
 */
export const SearchSuggestionsBlock = ({
  getRowFocus,
  isVisible,
  onPreacherPress,
  query,
  rowGutter,
}: {
  getRowFocus?: (index: number) => ListFocusGate | undefined
  isVisible: boolean
  onPreacherPress: (target: PreacherPressTarget) => void
  query: string
  rowGutter?: number
}) => {
  const typeQuery = useAction(typeSearchInput)
  const [contentHeight, setContentHeight] = useState(0)
  const progress = useMorphClock(isVisible, RESULTS_TRANSITION_DURATION_MS)
  const collapseStyle = useAnimatedStyle(() => ({
    height: contentHeight * progress.value,
    opacity: progress.value,
  }))

  const handleLayout = (event: LayoutChangeEvent) => {
    setContentHeight(event.nativeEvent.layout.height)
  }

  return (
    <Animated.View
      aria-hidden={!isVisible}
      testID='search-suggestions-slot'
      style={[styles.slot, collapseStyle]}
      pointerEvents={isVisible ? 'auto' : 'none'}
    >
      <View style={styles.measure} onLayout={handleLayout} testID='search-suggestions-measure'>
        <SearchSuggestions
          query={query}
          variant='list'
          rowGutter={rowGutter}
          getRowFocus={getRowFocus}
          onSelect={suggestion => {
            if (suggestion.category === 'preacher') {
              onPreacherPress({
                identity: {
                  avatar: suggestion.avatar,
                  id: suggestion.id,
                  name: suggestion.value,
                },
                preacher: suggestion.id,
              })
              return
            }
            typeQuery(suggestion.value)
          }}
        />
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // Absolute so the slot's animated height does not clamp the measured content.
  measure: { left: 0, position: 'absolute', right: 0, top: 0 },
  // Clipping the collapsed slot keeps the suggestions from bleeding into the
  // content below while the height animates to zero.
  slot: { overflow: 'hidden' },
})
