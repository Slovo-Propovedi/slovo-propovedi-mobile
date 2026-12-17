import { type Ref } from 'react'
import { type ViewInstance } from 'react-native'
import {
  type ListFocusElementBindings,
  type ListFocusGate,
  type ListFocusStopBindings,
} from '../list-navigation/types'

/**
 * Builds the web keyboard gate of one list row: its roving tab stop, focus
 * highlight and the extra member stops (⋯ menu, drag handle, action, …).
 * @param params - Row geometry and the list binding/ref factories.
 * @param params.elementsPerRow - Stops per row: 1, or row plus member stops.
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
  elementsPerRow: number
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

  const memberStops: ListFocusStopBindings[] = []
  for (let stop = 1; stop < elementsPerRow; stop += 1) {
    const elementIndex = rowElementIndex + stop
    const bindings = getElementBindings(elementIndex)
    memberStops.push({ ...bindings, ref: getElementRef(elementIndex) })
  }
  if (memberStops.length > 0) gate.memberStops = memberStops

  // Legacy two-stop rows (history, results, queue) keep the explicit ⋯ fields.
  const menuStop = elementsPerRow === 2 ? memberStops[0] : undefined
  if (menuStop !== undefined) {
    gate.menuOnFocus = menuStop.onFocus
    gate.menuRef = menuStop.ref
    gate.menuTabIndex = menuStop.tabIndex
  }

  return gate
}
