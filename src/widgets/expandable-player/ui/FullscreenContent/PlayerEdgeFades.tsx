import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet } from 'react-native'
import { PlayerTopGradient } from './PlayerTopGradient'

const styles = StyleSheet.create({
  bottomFade: {
    bottom: 0,
    height: 300,
    left: 0,
    pointerEvents: 'none',
    position: 'absolute',
    right: 0,
  },
})

// Non-interactive dark fades that keep the overlay controls readable against
// the artwork; `pointerEvents: 'none'` keeps every touch on the content below.
export const PlayerEdgeFades = () => (
  <>
    <PlayerTopGradient />
    <LinearGradient style={styles.bottomFade} colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.7)']} />
  </>
)
