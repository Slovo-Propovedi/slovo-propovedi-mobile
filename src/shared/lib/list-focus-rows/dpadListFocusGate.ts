import { useAction, useAtom } from '@reatom/npm-react'
import { type Ref, useCallback, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import { type ListFocusModel } from '../list-navigation/createListFocusModel'
import { useHeaderFocusEscapeTargets } from '../list-navigation/headerFocusEscape'
import { type ListFocusGate } from '../list-navigation/types'
import { type ListFocusKeyTarget } from './dpadFocusBindings'

/**
 * Native D-pad wiring of one list: the row gates the focus engine consumes and
 * the container that owns focus until the list is entered. Android delivers
 * hardware-keyboard arrows to this engine on phones and tablets as well as TVs.
 * @param model - Focus model of this list; an empty model offers no entry target
 *   (there is nothing to open, so a focusable container would be a dead end).
 * @param elementsPerRow - Focus stops per row: 2 with a ⋯ menu, 1 without.
 * @param enableHeaderFocusEscape - Wire the unentered container's arrow keys to
 *   the mounted header islands, so D-pad focus leaves the viewport-sized trap.
 * @param getElementRef - Stable ref callback of one flat roving stop.
 * @param elementTags - Mounted react tags by flat stop ordinal, for nextFocus.
 * @returns The per-row gate factory and the container key target.
 */
export const useDpadListFocusGate = (
  model: ListFocusModel,
  elementsPerRow: 1 | 2,
  enableHeaderFocusEscape: boolean,
  getElementRef: (elementIndex: number) => Ref<ViewInstance>,
  elementTags: ReadonlyMap<number, number>,
) => {
  const [isEntered] = useAtom(model.enteredAtom)
  const [focusedIndex] = useAtom(model.focusedIndexAtom)
  const [focusRequest] = useAtom(model.focusRequestAtom)
  const [containerFocusRequest] = useAtom(model.containerFocusRequestAtom)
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
      const menuElementIndex = rowElementIndex + 1
      const trackRowFocus = () => trackFocusedOrdinal(rowElementIndex)
      // Spatial search skips focusable children inside the focused row's rect,
      // so the ⋯ trigger needs explicit nextFocus links to be reachable. The
      // flat Up/Down chain mirrors the web roving: row → ⋯ → next row.
      const gate: ListFocusGate = {
        highlighted: isEntered && focusedIndex === rowElementIndex,
        menuRef: elementsPerRow === 2 ? getElementRef(menuElementIndex) : undefined,
        native: {
          focusable: isEntered,
          hasTVPreferredFocus: focusRequest === rowElementIndex,
          nextFocusDown: elementTags.get(menuElementIndex),
          nextFocusLeft: elementTags.get(rowElementIndex - 1),
          nextFocusRight: elementsPerRow === 2 ? elementTags.get(menuElementIndex) : undefined,
          nextFocusUp: elementTags.get(rowElementIndex - 1),
          onFocus: trackRowFocus,
        },
        onFocus: trackRowFocus,
        rowRef: getElementRef(rowElementIndex),
        tabIndex: -1,
      }

      if (elementsPerRow === 2)
        gate.nativeMenu = {
          focusable: isEntered,
          nextFocusDown: elementTags.get(menuElementIndex + 1),
          nextFocusLeft: elementTags.get(rowElementIndex),
          nextFocusRight: undefined,
          nextFocusUp: elementTags.get(rowElementIndex),
          onFocus: () => trackFocusedOrdinal(menuElementIndex),
        }

      return gate
    },
    [
      elementTags,
      elementsPerRow,
      focusRequest,
      focusedIndex,
      getElementRef,
      isEntered,
      trackFocusedOrdinal,
    ],
  )

  const keyTarget: ListFocusKeyTarget = {
    // Empty list: nothing to open, so the container must not hold focus.
    focusable: !isEntered && model.elementCount > 0,
    focusRestoreRequest: containerFocusRequest,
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
    // Focus events bubble: a focused row must not mark the wrapper as focused.
    onFocus: () => {
      if (!isEntered) setContainerFocused(true)
    },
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
