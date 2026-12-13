import { useAction, useAtom } from '@reatom/npm-react'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { Platform } from 'react-native'
import { isKeyboardFocusAtom } from '../focus-visibility/isKeyboardFocus'
import { markListFocusContainer } from './containerMarker'
import { createListFocusModel } from './createListFocusModel'
import {
  consumeKeyEvent,
  ENTER_KEY,
  isListFocusKeyEvent,
  NEXT_KEY,
  PREVIOUS_KEY,
} from './listFocusKeyEvent'
import { type ListFocusElementBindings } from './types'
import { useEntryFocusSuppression } from './useEntryFocusSuppression'

export const useListFocusNavigation = ({
  elementCount,
  onFocusedIndexChange,
}: {
  /** Flat element count: two roving stops (row + menu) per list row. */
  elementCount: number
  /** Scroll/focus integration point: receives the roved flat ordinal. */
  onFocusedIndexChange?: (elementIndex: number) => void
}) => {
  const model = useMemo(() => createListFocusModel(elementCount), [elementCount])
  const [isEntered] = useAtom(model.enteredAtom)
  const [focusedIndex] = useAtom(model.focusedIndexAtom)
  const [isKeyboardFocus] = useAtom(isKeyboardFocusAtom)
  const enter = useAction(model.enter)
  const exit = useAction(model.exit)
  const moveNext = useAction(model.moveNext)
  const movePrev = useAction(model.movePrev)
  const trackFocusedOrdinal = useAction(model.trackFocusedOrdinal)
  const { consumeEntryFocusSuppression, suppressNextEntryFocus } = useEntryFocusSuppression()
  const wasEnteredRef = useRef(false)
  const onFocusedIndexChangeRef = useRef(onFocusedIndexChange)
  useEffect(() => {
    onFocusedIndexChangeRef.current = onFocusedIndexChange
  })

  useEffect(() => {
    const wasEntered = wasEnteredRef.current
    wasEnteredRef.current = isEntered
    if (!isEntered) return
    // The entering event already carries real focus (a click or Tab landed on
    // the element), so following it would jump a list entered far down. Only
    // roves inside the entered list scroll and take focus.
    if (!wasEntered) return

    onFocusedIndexChangeRef.current?.(focusedIndex)
  }, [isEntered, focusedIndex])

  // Marker of the opt-in contract: the player's window-level shortcuts read it
  // and stay out of a list that owns the keyboard.
  const containerRef = useCallback((node: unknown) => {
    if (Platform.OS === 'web') markListFocusContainer(node)
  }, [])

  // Shift+Tab is a backward exit: the browser lands focus behind the list right
  // after this keydown, and that landing must not reopen the list.
  const exitBackward = () => {
    exit()
    suppressNextEntryFocus()
  }

  // Tab hands the list back to the page: only the roved element stays tabbable,
  // so native Tab order leaves the list on its own once the gate is dropped.
  const handleContainerKeyDown = (event: unknown) => {
    if (Platform.OS !== 'web') return

    if (!isListFocusKeyEvent(event)) return

    // Keys steer an entered list only: entry is the entry element's own
    // `onFocus`; the container also hosts header controls whose Tab bubbles here.
    if (!isEntered) return

    if (event.key === ENTER_KEY) {
      if (event.shiftKey) exitBackward()
      else exit()
      consumeKeyEvent(event)

      return
    }

    if (event.key === NEXT_KEY) {
      event.preventDefault()
      consumeKeyEvent(event)
      moveNext()

      return
    }

    if (event.key === PREVIOUS_KEY) {
      event.preventDefault()
      consumeKeyEvent(event)
      movePrev()
    }
  }

  const getElementBindings = (elementIndex: number): ListFocusElementBindings => {
    // Outside the list the first element stays the single entry tab stop;
    // inside it only the roved element does.
    const isRoved = isEntered ? focusedIndex === elementIndex : elementIndex === 0

    return {
      // Pointer focus paints no highlight (web): the rove stays, but the tint
      // marks keyboard/D-pad navigation only, like `:focus-visible`.
      highlighted:
        isEntered && focusedIndex === elementIndex && (isKeyboardFocus || Platform.OS !== 'web'),
      // Entry starts the rove on the element that actually gained focus: a
      // mouse click can land on any row, and Tab on the first one.
      onFocus: () => {
        // While entered, a click can move real focus anywhere in the list:
        // re-anchor the rove on it so the highlight and scroll follow suit.
        if (isEntered) trackFocusedOrdinal(elementIndex)
        // Shift+Tab just exited: the landing it causes stays outside the list.
        else if (!consumeEntryFocusSuppression()) enter(elementIndex)
      },
      tabIndex: isRoved ? 0 : -1,
    }
  }

  return {
    containerProps: { onKeyDown: handleContainerKeyDown, ref: containerRef },
    getElementBindings,
    // Native wiring (TV entry, back exit) reads the same model: one state home.
    model,
  }
}
