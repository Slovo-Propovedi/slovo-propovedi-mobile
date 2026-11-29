import { useCallback, useRef } from 'react'
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native'
import { hideSplashScreen } from './splashScreen'

const GATE_PROBE_ID = 'splash-insets-gate'

/**
 * Releases the splash on the start screen's first layout.
 *
 * The probe renders inside the inset-sync wrapper's single content container.
 * The native Android view places that container at the padded content box in the
 * same `WindowInsets` dispatch (before JS paints), and the wrapper's Yoga padding
 * applies on iOS/web, so the first laid-out frame is already correctly placed on
 * every platform. A first layout is therefore a safe release point; the 4s
 * fallback in `useSplashRelease` covers a missing or broken gate.
 */
export const SplashInsetsGate = () => {
  const hasReleasedRef = useRef(false)

  const handleLayout = useCallback(({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    // PROTOTYPE telemetry: the probe layout that releases the splash.
    console.log(
      `[INSETSYNC][JS] splash probe layout y=${layout.y} x=${layout.x} ` +
        `released=${hasReleasedRef.current}`,
    )
    if (hasReleasedRef.current) return

    hasReleasedRef.current = true
    hideSplashScreen()
  }, [])

  return <View style={styles.probe} testID={GATE_PROBE_ID} onLayout={handleLayout} />
}

const styles = StyleSheet.create({
  probe: { height: 0 },
})
