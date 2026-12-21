import { Platform, StyleSheet, View } from 'react-native'
import { useIsKeyboardFocus } from '../../lib/focus-visibility/useIsKeyboardFocus'
import { KeyHintCapsule } from '../list-focus-container/KeyHintCapsule'
import { ARROW_HINT_PRESETS } from '../list-focus-container/webHintPresets'
import { useArrowHintTarget } from './useArrowHintTarget'

// Floating clearance above the anchor: the chip's own height (36) plus a small
// gap, so it never overlaps the element or shifts the layout.
const CHIP_OFFSET = 36
// Extra breathing room between the chip and its group container: above the
// pill island and below the tab bar. The tab-bar gap is tighter so the chip
// sits close under the bar it describes.
const GROUP_GAP = { pill: 10, tabbar: 4 } as const

/**
 * Per-element arrow hint chip: while keyboard modality is armed and focus sits
 * on a member of an arrow-driven group (tab-bar buttons, mini pill buttons), a
 * small chip floats next to that group with its arrow hint. The pill chip
 * anchors above-left to the pill island and the tab-bar chip below the tab bar,
 * left-aligned with its inner content island, so both stay put while arrows
 * rove their buttons and a top tab bar never clips the chip at the screen edge.
 * It hides on blur/pointer. Rendered at the app root so ancestor clipping never
 * cuts it and sized to its content (no fixed width). Sliders use the region chip.
 */
export const ArrowHintOverlay = () => {
  const isKeyboardFocus = useIsKeyboardFocus()
  const target = useArrowHintTarget()
  if (Platform.OS !== 'web' || !isKeyboardFocus || target === null) return null
  const { group, left, rect } = target
  const top =
    group === 'pill'
      ? rect.top - CHIP_OFFSET - GROUP_GAP.pill
      : rect.top + rect.height + GROUP_GAP.tabbar

  return (
    <View pointerEvents='none' style={[styles.layer, styles.leftLayer, { left, top }]}>
      <KeyHintCapsule hints={ARROW_HINT_PRESETS[group]} />
    </View>
  )
}

const styles = StyleSheet.create({
  layer: {
    alignItems: 'center',
    position: 'absolute',
    zIndex: 100,
  },
  leftLayer: {
    alignItems: 'flex-start',
  },
})
