import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet } from 'react-native'
import { PlayerTopGradient } from './PlayerTopGradient'
import { playlistInlineViewportOffset } from './PlaylistInlineView.styles'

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
// The top fade ends exactly at the inline queue viewport top, so the queue
// below (cover block, pinned band, rows) stays gradient-free.
export const PlayerEdgeFades = ({
  insets,
}: {
  insets: { left: number; right: number; top: number }
}) => {
  const viewport = playlistInlineViewportOffset(insets)

  return (
    <>
      <PlayerTopGradient height={viewport.top} />
      <LinearGradient style={styles.bottomFade} colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.7)']} />
    </>
  )
}
