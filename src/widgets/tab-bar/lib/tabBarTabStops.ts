// The native Tab stop of a routed tab: only the active destination keeps it,
// and the search route moves it onto the search pill instead of the fallback
// routed slot. The remaining tab bar members are roved by Left/Right.
export const getRoutedTabTabIndex = ({
  isActiveSlot,
  isSearchFocused,
}: {
  isActiveSlot: boolean
  isSearchFocused: boolean
}): -1 | 0 => (isActiveSlot && !isSearchFocused ? 0 : -1)

export const getSearchSlotTabIndex = (isSearchFocused: boolean): -1 | 0 =>
  isSearchFocused ? 0 : -1
