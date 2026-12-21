import { useRef } from 'react'
import { StyleSheet, View, type ViewInstance } from 'react-native'
import { INDENTS } from '../theme/themed'
import { type HintChipClampTarget } from './hintChipClampDom'
import { type KeyHint, KeyHintCapsule } from './KeyHintCapsule'
import { useListFocusViewport } from './listFocusViewport'
import { useHintChipClamp } from './useHintChipClamp'

/**
 * Floating key-cap hints anchored to the list container viewport: the key name
 * is drawn as a key cap, the action after it as plain text, and several hints
 * are separated by a middle dot. It is the last child of the wrapper and
 * positions itself absolutely over the inner list's measured bounds, so the
 * list scrolls under a chip that stays on the list. On web the chip is sticky:
 * scrolling keeps it clamped below the top tab bar (or inside the player
 * surface for the fullscreen queue) instead of letting it leave the viewport.
 * @param props - Hint pairs and the list top clearance.
 * @param props.hints - Key/action pairs shown left to right.
 * @param props.topInset - Distance from the list top edge in dp; callers pass
 *   the top chrome reserve so the chip floats below the header islands/tab bar
 *   and above the list content, never over the first row.
 * @param props.clampTarget - Clamp edge used by the web sticky clamp.
 */
export const KeyHintChip = ({
  clampTarget = 'tabbar',
  hints,
  topInset = INDENTS.medium,
}: {
  clampTarget?: HintChipClampTarget
  hints: readonly KeyHint[]
  topInset?: number
}) => {
  const viewport = useListFocusViewport()
  const layerRef = useRef<ViewInstance>(null)
  const anchoredTop = viewport === null ? topInset : viewport.top + topInset
  const clampOffset = useHintChipClamp({ anchoredTop, clampTarget, layerRef })
  // Before the list reports its own layout, fall back to the wrapper box.
  const anchorStyle =
    viewport === null
      ? { left: 0, right: 0, top: topInset + clampOffset }
      : {
          left: viewport.left,
          top: viewport.top + topInset + clampOffset,
          width: viewport.width,
        }

  return (
    <View ref={layerRef} pointerEvents='none' style={[styles.layer, anchorStyle]}>
      <KeyHintCapsule hints={hints} />
    </View>
  )
}

const styles = StyleSheet.create({
  layer: {
    alignItems: 'center',
    position: 'absolute',
    zIndex: 2,
  },
})
