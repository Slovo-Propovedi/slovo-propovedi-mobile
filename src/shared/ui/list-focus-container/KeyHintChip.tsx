import { StyleSheet, View } from 'react-native'
import { INDENTS } from '../theme/themed'
import { type KeyHint, KeyHintCapsule } from './KeyHintCapsule'
import { useListFocusViewport } from './listFocusViewport'

/**
 * Floating key-cap hints anchored to the list container viewport: the key name
 * is drawn as a key cap, the action after it as plain text, and several hints
 * are separated by a middle dot. It is the last child of the wrapper and
 * positions itself absolutely over the inner list's measured bounds, so the
 * list scrolls under a chip that stays on the list.
 * @param props - Hint pairs and the list top clearance.
 * @param props.hints - Key/action pairs shown left to right.
 * @param props.topInset - Distance from the list top edge in dp; callers pass
 *   the top chrome reserve so the chip floats below the header islands/tab bar
 *   and above the list content, never over the first row.
 */
export const KeyHintChip = ({
  hints,
  topInset = INDENTS.medium,
}: {
  hints: readonly KeyHint[]
  topInset?: number
}) => {
  const viewport = useListFocusViewport()
  // Before the list reports its own layout, fall back to the wrapper box.
  const anchorStyle =
    viewport === null
      ? { left: 0, right: 0, top: topInset }
      : { left: viewport.left, top: viewport.top + topInset, width: viewport.width }

  return (
    <View pointerEvents='none' style={[styles.layer, anchorStyle]}>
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
