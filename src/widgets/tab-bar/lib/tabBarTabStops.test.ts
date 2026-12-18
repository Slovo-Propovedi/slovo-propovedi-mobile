import { getRoutedTabTabIndex, getSearchSlotTabIndex } from './tabBarTabStops'

describe('tab bar tab stops', () => {
  test('on a routed page only the active routed tab is a stop; the search pill is a roving member', () => {
    expect(getRoutedTabTabIndex({ isActiveSlot: true, isSearchFocused: false })).toBe(0)
    expect(getRoutedTabTabIndex({ isActiveSlot: false, isSearchFocused: false })).toBe(-1)
    expect(getSearchSlotTabIndex(false)).toBe(-1)
  })

  test('on the search route the search pill is the sole stop and no routed tab is tabbable', () => {
    // The routed fallback tab keeps its slot but search owns the active destination.
    expect(getRoutedTabTabIndex({ isActiveSlot: true, isSearchFocused: true })).toBe(-1)
    expect(getRoutedTabTabIndex({ isActiveSlot: false, isSearchFocused: true })).toBe(-1)
    expect(getSearchSlotTabIndex(true)).toBe(0)
  })
})
