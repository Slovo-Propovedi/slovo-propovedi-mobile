import { useCallback, useRef } from 'react'
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { hideSplashScreen } from './splashScreen'

const GATE_PROBE_ID = 'splash-insets-gate'

/**
 * Releases the splash once the start screen's inset padding is applied.
 *
 * Screen roots pad from the per-orientation insets cache, which seeds the boot
 * orientation synchronously from the native window snapshot, so the first
 * layout is normally already padded. This probe guards the case where even the
 * cache has nothing (web, a first-ever start with no stored entry): a layout
 * offset that reaches the live insets is the exact sign that padding is live.
 * A screen with zero insets releases on the first layout.
 */
export const SplashInsetsGate = () => {
  const { left, top } = useSafeAreaInsets()
  const hasReleasedRef = useRef(false)

  const handleLayout = useCallback(
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      if (hasReleasedRef.current) return
      if (layout.y < top || layout.x < left) return

      hasReleasedRef.current = true
      hideSplashScreen()
    },
    [left, top],
  )

  return <View style={styles.probe} testID={GATE_PROBE_ID} onLayout={handleLayout} />
}

const styles = StyleSheet.create({
  probe: { height: 0 },
})
