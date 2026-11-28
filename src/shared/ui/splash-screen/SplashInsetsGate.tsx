import { useCallback, useRef } from 'react'
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native'
import { hideSplashScreen } from './splashScreen'

const GATE_PROBE_ID = 'splash-insets-gate'

/**
 * Releases the splash once the start screen has gone through its first layout.
 *
 * The screen root pads its top and lateral insets natively (`InsetSyncView`),
 * inside the same first layout pass that produces this probe's layout event, so
 * there is no later JS delivery to wait for: the first laid-out frame is already
 * inset. A screen without insets releases the same way. The splash therefore
 * never shows an unpadded frame, and the route timeout stays the last resort.
 */
export const SplashInsetsGate = () => {
  const hasReleasedRef = useRef(false)

  const handleLayout = useCallback((_event: LayoutChangeEvent) => {
    if (hasReleasedRef.current) return

    hasReleasedRef.current = true
    hideSplashScreen()
  }, [])

  return <View style={styles.probe} testID={GATE_PROBE_ID} onLayout={handleLayout} />
}

const styles = StyleSheet.create({
  probe: { height: 0 },
})
