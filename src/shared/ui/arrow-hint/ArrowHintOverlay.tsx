import { useAtom } from '@reatom/npm-react'
import { Platform, StyleSheet, View } from 'react-native'
import { useIsKeyboardFocus } from '../../lib/focus-visibility/useIsKeyboardFocus'
import { useIsWideLayout } from '../layout/lib/useIsWideLayout'
import { isBarCollapsedAtom } from '../layout/model'
import { KeyHintCapsule } from '../list-focus-container/KeyHintCapsule'
import { ARROW_HINT_PRESETS } from '../list-focus-container/webHintPresets'
import { useArrowHintTarget } from './useArrowHintTarget'

// Floating clearance above the anchor: the chip's own height (36) plus a small
// gap, so it never overlaps the element or shifts the layout.
const CHIP_OFFSET = 36
// Extra breathing room between the chip and its group container: above the
// pill island and the compact bottom cluster, and below a top tab bar. The
// tab-bar gap is tighter so the chip sits close under the bar it describes.
const GROUP_GAP = { compactCluster: 10, pill: 10, tabbar: 4 } as const

/**
 * Per-element arrow hint chip: while keyboard modality is armed and focus sits
 * on a member of an arrow-driven group (tab-bar buttons, mini pill buttons), a
 * small chip floats next to that group with its arrow hint. Wide: the pill chip
 * anchors above-left to the island and the tab-bar chip below the top tab bar,
 * left-aligned with its inner content island. Compact: the single-button pill
 * shows no chip; the tab-bar chip anchors above the mini player / merged bottom
 * line and hides while the collapsed bar owns no roving. Hides on blur/pointer.
 * Rendered at the app root so ancestor clipping never cuts it and sized to its
 * content. Sliders use the region chip.
 */
export const ArrowHintOverlay = () => {
  const isKeyboardFocus = useIsKeyboardFocus()
  const [isBarCollapsed] = useAtom(isBarCollapsedAtom)
  const isWide = useIsWideLayout()
  const target = useArrowHintTarget()
  if (Platform.OS !== 'web' || !isKeyboardFocus || target === null) return null
  const { group, left, pillTop, rect } = target
  // State C: the merged compact line collapses the tab bar into one button with
  // no arrow roving, so it has no chip either.
  if (group === 'tabbar' && !isWide && isBarCollapsed) return null
  const top =
    group === 'pill'
      ? rect.top - CHIP_OFFSET - GROUP_GAP.pill
      : isWide
        ? rect.top + rect.height + GROUP_GAP.tabbar
        : (pillTop ?? rect.top) - CHIP_OFFSET - GROUP_GAP.compactCluster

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
