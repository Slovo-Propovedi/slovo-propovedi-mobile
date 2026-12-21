import { Platform, StyleSheet, View } from 'react-native'
import { useIsKeyboardFocus } from '../../lib/focus-visibility/useIsKeyboardFocus'
import { KeyHintCapsule } from '../list-focus-container/KeyHintCapsule'
import { ARROW_HINT_PRESETS } from '../list-focus-container/webHintPresets'
import { useArrowHintTarget } from './useArrowHintTarget'

// Floating clearance above the focused element: the chip's own height plus a
// small gap, so it never overlaps the element or shifts the layout.
const CHIP_OFFSET = 36

/**
 * Per-element arrow hint chip: while keyboard modality is armed and focus sits
 * on a member of an arrow-driven group (slider cards, tab-bar buttons, mini
 * pill buttons), a small chip floats above that element with the group's arrow
 * hint. It follows focus across members and hides on blur/pointer. Rendered at
 * the app root so ancestor clipping never cuts it; coexists with the region
 * hint chips.
 */
export const ArrowHintOverlay = () => {
  const isKeyboardFocus = useIsKeyboardFocus()
  const target = useArrowHintTarget()
  if (Platform.OS !== 'web' || !isKeyboardFocus || target === null) return null
  const { group, rect } = target

  return (
    <View
      pointerEvents='none'
      style={[styles.layer, { left: rect.left, top: rect.top - CHIP_OFFSET, width: rect.width }]}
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
})
