import { type Ref } from 'react'
import { type ViewInstance } from 'react-native'
import { type ListFocusElementBindings, type ListFocusGate } from '../list-navigation/types'

/**
 * Builds the web keyboard gate of one list row: its roving tab stop, focus
 * highlight and — for a two-stop row — the interleaved ⋯ menu stop.
 * @param params - Row geometry and the list binding/ref factories.
 * @param params.elementsPerRow - Stops per row: 2 with a ⋯ menu, 1 without.
 * @param params.getElementBindings - Roving bindings of one flat ordinal.
 * @param params.getElementRef - Stable callback ref of one flat ordinal.
 * @param params.rowIndex - Zero-based row index in the list.
 * @returns The row focus gate consumed by the row component.
 */
export const buildWebRowFocus = ({
  elementsPerRow,
  getElementBindings,
  getElementRef,
  rowIndex,
}: {
  elementsPerRow: 1 | 2
  getElementBindings: (elementIndex: number) => ListFocusElementBindings
  getElementRef: (elementIndex: number) => Ref<ViewInstance>
  rowIndex: number
}): ListFocusGate => {
  const rowElementIndex = rowIndex * elementsPerRow
  const rowBindings = getElementBindings(rowElementIndex)
  const gate: ListFocusGate = {
    focused: rowBindings.focused,
    highlighted: rowBindings.highlighted,
    onFocus: rowBindings.onFocus,
    rowRef: getElementRef(rowElementIndex),
    tabIndex: rowBindings.tabIndex,
  }

  if (elementsPerRow === 2) {
    gate.menuOnFocus = getElementBindings(rowElementIndex + 1).onFocus
    gate.menuRef = getElementRef(rowElementIndex + 1)
    gate.menuTabIndex = getElementBindings(rowElementIndex + 1).tabIndex
  }

  return gate
}
