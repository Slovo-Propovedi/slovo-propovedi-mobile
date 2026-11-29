import { useCallback, useRef } from 'react'
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native'
import { useOrientationInsets } from '../layout/lib/useOrientationInsets'
import { hideSplashScreen } from './splashScreen'

const GATE_PROBE_ID = 'splash-insets-gate'

/**
 * Releases the splash once the start screen's inset padding is applied.
 *
 * The inset-sync wrapper pads from the per-orientation insets cache, so the
 * probe must render inside it and checks the same source the padding uses: the
 * cached values when the orientation is known, the live delivery while it is
 * not. A layout offset that reaches those values is the exact sign that the
 * padding is live; a screen with zero insets releases on the first layout. The
 * splash stays held for the case where even the cache has nothing yet
 * (first-ever start with no stored entry) — the frame then shifts once when the
 * live delivery lands, but it is never shown.
 */
export const SplashInsetsGate = () => {
  const { left, top } = useOrientationInsets()
  const hasReleasedRef = useRef(false)

  const handleLayout = useCallback(
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      // PROTOTYPE telemetry: every probe layout, including the held state.
      console.log(
        `[INSETSYNC][JS] splash probe layout y=${layout.y} x=${layout.x} ` +
          `top=${top} left=${left} released=${hasReleasedRef.current}`,
      )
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
