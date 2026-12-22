import { type Ref } from 'react'
import { type ViewInstance } from 'react-native'
import { type ListFocusGate, type ListFocusStopBindings } from '../list-navigation/types'

/**
 * Builds the focus gate of one row in an entered D-pad list.
 * @param params - Roving state, mounted native tags and focus reporting.
 * @param params.elementCount - Flat roving element count (rows × stops per row).
 * @param params.elementTags - Mounted react tags by flat stop ordinal.
 * @param params.elementsPerRow - Focus stops per row: the row plus its members.
 * @param params.focusRequest - Pending native focus request ordinal, if any.
 * @param params.focusedIndex - Current roved flat ordinal.
 * @param params.getElementRef - Stable ref callback of one flat stop.
 * @param params.isEntered - Whether the list is entered by D-pad focus.
 * @param params.isKeyboardFocus - Whether the keyboard/D-pad modality is armed.
 * @param params.rowIndex - Zero-based row index in the list.
 * @param params.trackFocusedOrdinal - Records the natively focused ordinal.
 * @returns The row gate consumed by the row component.
 */
export const createDpadRowFocus = ({
  elementCount,
  elementsPerRow,
  elementTags,
  focusedIndex,
  focusRequest,
  getElementRef,
  isEntered,
  isKeyboardFocus,
  rowIndex,
  trackFocusedOrdinal,
}: {
  elementCount: number
  elementsPerRow: number
  elementTags: ReadonlyMap<number, number>
  focusedIndex: number
  focusRequest: null | number
  getElementRef: (elementIndex: number) => Ref<ViewInstance>
  isEntered: boolean
  isKeyboardFocus: boolean
  rowIndex: number
  trackFocusedOrdinal: (elementIndex: number) => void
}): ListFocusGate => {
  // The ribbon wraps at its ends: the last stop's Down points at the first
  // stop and the first stop's Up at the last. When the opposite end is not
  // mounted (virtualization), the route falls back to the stop's own tag —
  // a safe clamp that never loses focus; the route re-resolves once the
  // opposite end's tag registers.
  const nextDownTag = (elementIndex: number, selfTag: number | undefined): number | undefined => {
    const next = elementTags.get(elementIndex + 1)
    if (next !== undefined) return next

    return elementIndex + 1 >= elementCount ? (elementTags.get(0) ?? selfTag) : selfTag
  }
  const nextUpTag = (elementIndex: number, selfTag: number | undefined): number | undefined => {
    const previous = elementTags.get(elementIndex - 1)
    if (previous !== undefined) return previous

    return elementIndex === 0 ? (elementTags.get(elementCount - 1) ?? selfTag) : selfTag
  }
  const rowElementIndex = rowIndex * elementsPerRow
  const rowTag = elementTags.get(rowElementIndex)
  const trackRowFocus = () => trackFocusedOrdinal(rowElementIndex)
  const gate: ListFocusGate = {
    focused: isEntered && focusedIndex === rowElementIndex,
    highlighted: isKeyboardFocus && isEntered && focusedIndex === rowElementIndex,
    menuRef: elementsPerRow > 1 ? getElementRef(rowElementIndex + 1) : undefined,
    native: {
      focusable: isEntered,
      hasTVPreferredFocus: focusRequest === rowElementIndex,
      nextFocusDown: nextDownTag(rowElementIndex, rowTag),
      nextFocusLeft: elementTags.get(rowElementIndex - 1),
      nextFocusRight: elementsPerRow > 1 ? elementTags.get(rowElementIndex + 1) : undefined,
      nextFocusUp: nextUpTag(rowElementIndex, rowTag),
      onFocus: trackRowFocus,
    },
    onFocus: trackRowFocus,
    rowRef: getElementRef(rowElementIndex),
    tabIndex: -1,
  }
  if (elementsPerRow <= 1) return gate

  const memberStops: ListFocusStopBindings[] = []
  for (let stop = 1; stop < elementsPerRow; stop += 1) {
    const elementIndex = rowElementIndex + stop
    const prevTag = elementTags.get(elementIndex - 1)
    const isLastStop = stop === elementsPerRow - 1
    const nextTag = elementTags.get(elementIndex + 1)
    const onFocus = () => trackFocusedOrdinal(elementIndex)
    const focused = isEntered && focusedIndex === elementIndex
    const selfTag = elementTags.get(elementIndex)
    memberStops.push({
      focused,
      highlighted: isKeyboardFocus && focused,
      native: {
        focusable: isEntered,
        nextFocusDown: nextDownTag(elementIndex, selfTag),
        nextFocusLeft: prevTag,
        nextFocusRight: isLastStop ? undefined : nextTag,
        nextFocusUp: nextUpTag(elementIndex, selfTag) ?? prevTag,
        onFocus,
      },
      onFocus,
      ref: getElementRef(elementIndex),
      tabIndex: -1,
    })
  }
  gate.memberStops = memberStops
  gate.nativeMenu = memberStops[0]?.native
  return gate
}
