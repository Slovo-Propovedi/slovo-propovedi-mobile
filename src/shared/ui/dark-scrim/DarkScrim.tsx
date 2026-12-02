import { StyleSheet, View } from 'react-native'
import { DARK_SCRIM_COLOR } from './darkScrim'

/**
 * Shared flat darkening layer for the playlist cover and page background. It
 * carries the darkening the cover's blur tint used to provide; the blur itself
 * stays on the cover. The host defines the plane and the scrim is painted
 * exactly once on it; `pointerEvents='none'` keeps it inert.
 */
export const DarkScrim = () => (
  <View pointerEvents='none' style={[StyleSheet.absoluteFill, styles.scrim]} />
)

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: DARK_SCRIM_COLOR,
  },
})
