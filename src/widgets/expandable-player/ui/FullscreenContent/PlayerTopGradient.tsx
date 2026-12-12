import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet } from 'react-native'

// Readability fade along the window's top edge. Shared by the player's edge
// fades and the inline queue's pinned band copy: the band sits under this
// gradient, so its backdrop copy must paint the same layer at the same window
// coordinates to be indistinguishable from the real backdrop behind it.
const styles = StyleSheet.create({
  fade: {
    height: 140,
    left: 0,
    pointerEvents: 'none',
    position: 'absolute',
    right: 0,
    top: 0,
  },
})

export const PlayerTopGradient = () => (
  <LinearGradient style={styles.fade} colors={['rgba(0,0,0,0.7)', 'rgba(0,0,0,0)']} />
)
