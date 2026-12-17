import { type Ref } from 'react'
import { type ViewInstance } from 'react-native'
import { type ListFocusGate } from '../list-navigation/types'

/**
 * Builds the focus gate of one row in an entered D-pad list.
 * @param params - Roving state, mounted native tags and focus reporting.
 * @param params.elementTags - Mounted react tags by flat stop ordinal.
 * @param params.elementsPerRow - Focus stops per row (the native gate maps the
 *   legacy row + optional menu layout).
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
  const rowElementIndex = rowIndex * elementsPerRow
  const menuElementIndex = rowElementIndex + 1
  const rowTag = elementTags.get(rowElementIndex)
  const menuTag = elementsPerRow === 2 ? elementTags.get(menuElementIndex) : undefined
  const trackRowFocus = () => trackFocusedOrdinal(rowElementIndex)
  // Ends clamp onto themselves so an entered list traps focus inside its bounds.
  const gate: ListFocusGate = {
    focused: isEntered && focusedIndex === rowElementIndex,
    highlighted: isKeyboardFocus && isEntered && focusedIndex === rowElementIndex,
    menuRef: elementsPerRow === 2 ? getElementRef(menuElementIndex) : undefined,
    native: {
      focusable: isEntered,
      hasTVPreferredFocus: focusRequest === rowElementIndex,
      nextFocusDown:
        elementsPerRow === 2
          ? (menuTag ?? rowTag)
          : (elementTags.get(rowElementIndex + 1) ?? rowTag),
      nextFocusLeft: elementTags.get(rowElementIndex - 1),
      nextFocusRight: elementsPerRow === 2 ? menuTag : undefined,
      nextFocusUp: elementTags.get(rowElementIndex - 1) ?? rowTag,
      onFocus: trackRowFocus,
    },
    onFocus: trackRowFocus,
    rowRef: getElementRef(rowElementIndex),
    tabIndex: -1,
  }

  if (elementsPerRow === 2)
    gate.nativeMenu = {
      focusable: isEntered,
      nextFocusDown: elementTags.get(menuElementIndex + 1) ?? menuTag,
      nextFocusLeft: rowTag,
      nextFocusRight: undefined,
      nextFocusUp: rowTag,
      onFocus: () => trackFocusedOrdinal(menuElementIndex),
    }

  return gate
}
