import { useAction, useAtom } from '@reatom/npm-react'
import { useCallback } from 'react'
import { type ViewInstance } from 'react-native'
import { type ListFocusModel } from '../list-navigation/createListFocusModel'
import { type ListFocusGate } from '../list-navigation/types'

export interface ListFocusContainerBindings {
  onKeyDown: (event: unknown) => void
  /**
   * Native TV only: present while this surface opts into D-pad entry, absent on
   * phones and web, where the container stays a plain non-pressable `View`.
   */
  pressTarget?: ListFocusPressTarget
  ref?: (node: null | ViewInstance) => void
}

// Native TV container binding: while the list is closed the container itself is
// the only focusable element, and OK/Enter on it enters the list.
interface ListFocusPressTarget {
  focusable: boolean
  hasTVPreferredFocus: boolean
  onPress: () => void
}

/**
 * Native TV wiring of one list: the row gates the focus engine consumes and the
 * container that owns focus until the list is entered.
 * @param model - Focus model of this list.
 * @param elementsPerRow - Focus stops per row: 2 with a ⋯ menu, 1 without.
 * @returns The per-row gate factory and the container press target.
 */
export const useTvListFocusGate = (model: ListFocusModel, elementsPerRow: 1 | 2) => {
  const [isEntered] = useAtom(model.enteredAtom)
  const [focusedIndex] = useAtom(model.focusedIndexAtom)
  const [focusRequest] = useAtom(model.focusRequestAtom)
  const [hasBeenEntered] = useAtom(model.hasBeenEnteredAtom)
  const enter = useAction(model.enter)
  const trackFocusedOrdinal = useAction(model.trackFocusedOrdinal)

  // The native engine moves focus, so every element reports its own gain. The
  // model only records where focus actually is; the highlight follows it.
  const getRowFocus = useCallback(
    (rowIndex: number): ListFocusGate => {
      const rowElementIndex = rowIndex * elementsPerRow
      const gate: ListFocusGate = {
        highlighted: isEntered && focusedIndex === rowElementIndex,
        native: {
          focusable: isEntered,
          hasTVPreferredFocus: focusRequest === rowElementIndex,
        },
        onFocus: () => trackFocusedOrdinal(rowElementIndex),
        tabIndex: -1,
      }

      if (elementsPerRow === 2)
        gate.nativeMenu = {
          focusable: isEntered,
          onFocus: () => trackFocusedOrdinal(rowElementIndex + 1),
        }

      return gate
    },
    [elementsPerRow, focusRequest, focusedIndex, isEntered, trackFocusedOrdinal],
  )

  const pressTarget: ListFocusPressTarget = {
    focusable: !isEntered,
    // Leaving the list hands focus back; a fresh list never grabs the route's
    // initial focus. Pressable hands its event to onPress, so the entry start
    // index stays the model default, never the event object.
    hasTVPreferredFocus: hasBeenEntered && !isEntered,
    onPress: () => enter(),
  }

  return { getRowFocus, pressTarget }
}
