import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet } from 'react-native'

// Readability fade along the window's top edge. Its height ends exactly at
// the inline queue viewport top, so the whole queue below (cover block, pinned
// band, rows) stays gradient-free smooth artwork plus scrim — the band's
// backdrop copy matches that region with no gradient edge to misalign.
const styles = StyleSheet.create({
  fade: {
    left: 0,
    pointerEvents: 'none',
    position: 'absolute',
    right: 0,
    top: 0,
  },
})

export const PlayerTopGradient = ({ height }: { height: number }) => (
  <LinearGradient style={[styles.fade, { height }]} colors={['rgba(0,0,0,0.7)', 'rgba(0,0,0,0)']} />
)
