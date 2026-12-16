import { useCallback, useRef } from 'react'
import { StyleSheet, View } from 'react-native'
import { markSplashScreenLaidOut } from './splashState'

const GATE_PROBE_ID = 'splash-insets-gate'

/**
 * Reports the start screen's first layout to the splash gate.
 *
 * The probe renders inside the inset-sync wrapper's single content container,
 * so the first laid-out frame already sits in the padded content box on every
 * platform. `useSplashRelease` keeps the splash until this layout, the local
 * content hydration and the theme hydration are all reported; the cap there is
 * the safety net for a missing or broken gate.
 */
export const SplashInsetsGate = () => {
  const hasReportedRef = useRef(false)

  const handleLayout = useCallback(() => {
    if (hasReportedRef.current) return

    hasReportedRef.current = true
    markSplashScreenLaidOut()
  }, [])

  return <View style={styles.probe} testID={GATE_PROBE_ID} onLayout={handleLayout} />
}

const styles = StyleSheet.create({
  probe: { height: 0 },
})
