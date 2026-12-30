import MaskedView from '@react-native-masked-view/masked-view'
import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet, View } from 'react-native'
import { PANEL_FADE_END_SPACER_TEST_ID, PANEL_FADE_GRADIENT_TEST_ID } from './panelFadeMask'
import { type PanelEdgeFadeProps } from './types'

// Mask alpha decides visibility: opaque black keeps content visible, transparent
// hides it. Stops differ in alpha only so Android's ARGB mask bitmap stays clean.
const FADE_COLORS = ['#000000', '#00000000'] as const

// Explicit vertical ramp, top (visible) -> bottom (transparent); expo-linear-gradient
// defaults to top-to-bottom, but the explicit vectors keep the intent locked.
const FADE_START = { x: 0.5, y: 0 }
const FADE_END = { x: 0.5, y: 1 }

/**
 * Vertical panel-edge fade using the same mask mechanism as the marquee text
 * edge fade: on native a `MaskedView` with an opaque column, a linear gradient
 * band and a transparent end spacer; the panel content is never tinted.
 * @param props - Faded children, band geometry and container style.
 * @param props.children - Content rendered under the mask.
 * @param props.endInset - Inset from the container bottom where the fade ends.
 * @param props.fadeHeight - Height of the vertical fade band.
 * @param props.style - Container style.
 * @param props.testID - Test hook of the container.
 */
export const PanelEdgeFade = ({
  children,
  endInset,
  fadeHeight,
  style,
  testID,
}: PanelEdgeFadeProps) => (
  <MaskedView
    style={style}
    testID={testID}
    maskElement={
      <View style={styles.mask}>
        <View style={styles.opaque} />
        <LinearGradient
          end={FADE_END}
          start={FADE_START}
          colors={FADE_COLORS}
          style={{ height: fadeHeight }}
          testID={PANEL_FADE_GRADIENT_TEST_ID}
        />
        <View style={{ height: endInset }} testID={PANEL_FADE_END_SPACER_TEST_ID} />
      </View>
    }
  >
    {children}
  </MaskedView>
)

const styles = StyleSheet.create({
  mask: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'column',
  },
  opaque: {
    backgroundColor: '#000',
    flex: 1,
  },
})
