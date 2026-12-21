import { Platform, StyleSheet, View } from 'react-native'
import { useIsKeyboardFocus } from '../../lib/focus-visibility/useIsKeyboardFocus'
import { KeyHintCapsule } from '../list-focus-container/KeyHintCapsule'
import { ARROW_HINT_PRESETS } from '../list-focus-container/webHintPresets'
import { useArrowHintTarget } from './useArrowHintTarget'

// Floating clearance above the anchor: the chip's own height (36) plus a small
// gap, so it never overlaps the element or shifts the layout.
const CHIP_OFFSET = 36
// Extra breathing room when the chip is anchored above the pill island.
const PILL_ISLAND_GAP = 10

/**
 * Per-element arrow hint chip: while keyboard modality is armed and focus sits
 * on a member of an arrow-driven group (tab-bar buttons, mini pill buttons), a
 * small chip floats above that group with its arrow hint. The pill chip
 * anchors above-left to the pill island and stays put while arrows rove its
 * buttons; the tab-bar chip centers above the focused button. It hides on
 * blur/pointer. Rendered at the app root so ancestor clipping never cuts it
 * and sized to its content (no fixed width). Sliders use the region chip.
 */
export const ArrowHintOverlay = () => {
  const isKeyboardFocus = useIsKeyboardFocus()
  const target = useArrowHintTarget()
  if (Platform.OS !== 'web' || !isKeyboardFocus || target === null) return null
  const { group, rect } = target
  const isPill = group === 'pill'

  return (
    <View
      pointerEvents='none'
      style={
        isPill
          ? [
              styles.layer,
              styles.pillLayer,
              { left: rect.left, top: rect.top - CHIP_OFFSET - PILL_ISLAND_GAP },
            ]
          : [
              styles.layer,
              {
                left: rect.left + rect.width / 2,
                top: rect.top - CHIP_OFFSET,
                transform: [{ translateX: '-50%' }],
              },
            ]
      }
    >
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
  pillLayer: {
    alignItems: 'flex-start',
  },
})
