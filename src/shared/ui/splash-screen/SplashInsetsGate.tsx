import { useCallback, useRef } from 'react'
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { hideSplashScreen } from './splashScreen'

const GATE_PROBE_ID = 'splash-insets-gate'

/**
 * Releases the splash once the screen's native `SafeAreaView` has applied its
 * insets.
 *
 * The native view receives insets through an asynchronous Fabric state commit,
 * so a screen root lays out unpadded first: drawing that frame shows the
 * content under the status bar and then shifts it down. Rendered as the first
 * child of the screen's `SafeAreaView`, this zero-height probe sits at the
 * padding origin, so a layout offset that reaches the insets is the exact sign
 * that the padding is live. A screen with zero insets releases on the first
 * layout.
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
