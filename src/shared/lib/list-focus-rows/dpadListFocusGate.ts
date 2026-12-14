import { useAction, useAtom } from '@reatom/npm-react'
import { useCallback, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { type ListFocusModel } from '../list-navigation/createListFocusModel'
import { useHeaderFocusEscapeTargets } from '../list-navigation/headerFocusEscape'
import { type ListFocusGate } from '../list-navigation/types'

export interface ListFocusContainerBindings {
  /**
   * Native D-pad platforms only: present while this surface opts into D-pad
   * entry, absent on web and iOS, where the container stays a plain
   * non-pressable `View`.
   */
  keyTarget?: ListFocusKeyTarget
  onKeyDown: (event: unknown) => void
  ref?: (node: null | ViewInstance) => void
}

// Native D-pad container binding: while the list is closed the container itself
// is the only focusable element, and OK/Enter on it enters the list. The press
// here is the fork's remote key press (`topPressIn`/`topPressOut` dispatched on
// ENTER/DPAD_CENTER of the focused view), never a touch gesture: the container
// stays inert to fingers so a swipe or tap over the list keeps scrolling it.
interface ListFocusKeyTarget {
  focusable: boolean
  hasTVPreferredFocus: boolean
  nextFocusLeft?: number
  nextFocusRight?: number
  nextFocusUp?: number
  onBlur: () => void
  onFocus: () => void
  onPressIn: () => void
  onPressOut: () => void
}

/**
 * Native D-pad wiring of one list: the row gates the focus engine consumes and
 * the container that owns focus until the list is entered. Android delivers
 * hardware-keyboard arrows to this engine on phones and tablets as well as TVs.
 * @param model - Focus model of this list; an empty model offers no entry target
 *   (there is nothing to open, so a focusable container would be a dead end).
 * @param elementsPerRow - Focus stops per row: 2 with a ⋯ menu, 1 without.
 * @param enableHeaderFocusEscape - Wire the unentered container's arrow keys to
 *   the mounted header islands, so D-pad focus leaves the viewport-sized trap.
 * @returns The per-row gate factory and the container key target.
 */
export const useDpadListFocusGate = (
  model: ListFocusModel,
  elementsPerRow: 1 | 2,
  enableHeaderFocusEscape: boolean,
) => {
  const [isEntered] = useAtom(model.enteredAtom)
  const [focusedIndex] = useAtom(model.focusedIndexAtom)
  const [focusRequest] = useAtom(model.focusRequestAtom)
  const [hasBeenEntered] = useAtom(model.hasBeenEnteredAtom)
  const enter = useAction(model.enter)
  const setContainerFocused = useAction(model.setContainerFocused)
  const trackFocusedOrdinal = useAction(model.trackFocusedOrdinal)
  const headerEscapeTargets = useHeaderFocusEscapeTargets()
  // A complete key press is a press-in followed by a press-out on the same
  // focused view; a lone press-out (a stale key-up after a focus change) must
  // not enter the list.
  const isKeyPressedRef = useRef(false)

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

  const keyTarget: ListFocusKeyTarget = {
    // Empty list: nothing to open, so the container must not hold focus.
    focusable: !isEntered && model.elementCount > 0,
    // Leaving the list hands focus back; a fresh list never grabs the route's
    // initial focus. The entry always starts on the model default ordinal.
    hasTVPreferredFocus: hasBeenEntered && !isEntered && model.elementCount > 0,
    nextFocusLeft: enableHeaderFocusEscape ? headerEscapeTargets.left : undefined,
    nextFocusRight: enableHeaderFocusEscape ? headerEscapeTargets.right : undefined,
    // The viewport-sized container traps native directional search: header
    // islands, tab bar and back button lie inside its rect. An explicit Up
    // route escapes the trap before the list is entered.
    nextFocusUp: enableHeaderFocusEscape ? headerEscapeTargets.up : undefined,
    onBlur: () => setContainerFocused(false),
    // The wrapper regains native focus when a Back exit returns it here; the
    // hint chip reads this to show the OK hint only on a focused wrapper.
    onFocus: () => setContainerFocused(true),
    onPressIn: () => {
      isKeyPressedRef.current = true
    },
    onPressOut: () => {
      if (!isKeyPressedRef.current) return

      isKeyPressedRef.current = false
      enter()
    },
  }

  return { getRowFocus, keyTarget }
}
