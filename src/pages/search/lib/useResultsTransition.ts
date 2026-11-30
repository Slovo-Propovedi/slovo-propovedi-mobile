import { useState } from 'react'
import { useAnimatedStyle } from 'react-native-reanimated'
import { useMorphClock } from 'shared/lib/hooks/useMorphClock'
import { getResultsTransitionStyles, RESULTS_TRANSITION_DURATION_MS } from './resultsTransition'

/**
 * Drives one page morph off a boolean driver. The same clock feeds the title
 * fold, the scope fold and the category reveal; the page runs one instance per
 * driver (query threshold for the title, submitted pose for the scope slot).
 * @param isExpanded - Whether the driven pose is the expanded one.
 */
export const useResultsTransition = (isExpanded: boolean) => {
  // Whether the last transition finished in the current direction. The lazy
  // initializer runs once, so a page mounted straight into the expanded pose
  // starts already settled.
  const [isSettled, setSettled] = useState(isExpanded)
  const progress = useMorphClock(isExpanded, RESULTS_TRANSITION_DURATION_MS, setSettled)

  // The updaters close over the SharedValue directly: a plain container object
  // (the clock) is not a shared value, so Reanimated treats it as a React
  // dependency instead of a UI-thread input.
  const titleStyle = useAnimatedStyle(() => getResultsTransitionStyles(progress.value).title)
  const scopeStyle = useAnimatedStyle(() => getResultsTransitionStyles(progress.value).scope)
  const categoriesStyle = useAnimatedStyle(
    () => getResultsTransitionStyles(progress.value).categories,
  )

  return { categoriesStyle, isSettled, scopeStyle, titleStyle }
}
