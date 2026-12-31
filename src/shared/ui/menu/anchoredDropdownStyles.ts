import { StyleSheet } from 'react-native'

export const anchoredDropdownStyles = StyleSheet.create({
  backdrop: { flex: 1 },
  // A native Modal opens its own view hierarchy, so the gesture root fills it.
  gestureRoot: { flex: 1 },
})
