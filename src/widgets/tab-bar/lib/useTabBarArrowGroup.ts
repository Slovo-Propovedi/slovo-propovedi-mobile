import { useArrowGroup } from 'shared/lib/arrow-group'

/**
 * Horizontal roving group of the tab bar: the routed tabs plus the search pill
 * as its trailing member. Left/Right move real DOM focus with clamping, while
 * Tab stays with the page cycle so the tab bar exits as one stop.
 * @param options - Tab bar composition.
 * @param options.hasSearch - Whether the search pill is a group member.
 * @param options.isSuspended - Collapsed/merged pose: the single tab circle owns no arrow roving.
 * @param options.routeCount - Number of routed tab slots before the search pill.
 * @returns Container keydown props and per-member ref getters.
 */
export const useTabBarArrowGroup = ({
  hasSearch,
  isSuspended = false,
  routeCount,
}: {
  hasSearch: boolean
  /** Collapsed/merged pose: the single tab circle owns no arrow roving. */
  isSuspended?: boolean
  routeCount: number
}) =>
  useArrowGroup({
    isSuspended,
    itemCount: routeCount + (hasSearch ? 1 : 0),
    orientation: 'horizontal',
  })
