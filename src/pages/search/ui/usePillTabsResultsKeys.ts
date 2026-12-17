import { useCallback } from 'react'
import { useWebFocusOnKey } from 'shared/lib/list-navigation'

/**
 * Web vertical keys of the search results categories: Down jumps into the
 * results list (pageList) and Up returns to the page search field.
 * @param enabled - Whether the results category row is the active pose.
 * @returns Combined keydown handler for one category segment.
 */
export const usePillTabsResultsKeys = (enabled: boolean) => {
  const handleDown = useWebFocusOnKey('pageList', 'ArrowDown', enabled)
  const handleUp = useWebFocusOnKey('pageSearch', 'ArrowUp', enabled)

  return useCallback(
    (event: unknown) => {
      handleDown(event)
      handleUp(event)
    },
    [handleDown, handleUp],
  )
}
