import { useAction, useAtom } from '@reatom/npm-react'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { Platform } from 'react-native'
import { markListFocusContainer } from './containerMarker'
import { createListFocusModel } from './createListFocusModel'

const ENTER_KEY = 'Tab'
const NEXT_KEY = 'ArrowDown'
const PREVIOUS_KEY = 'ArrowUp'

// The hook is the web wiring layer; the model stays platform-neutral. Keys only
// rove the model: wrappers get every change through `onFocusedIndexChange` and
// own scrolling (and any DOM focus follow) there.
interface ListFocusKeyEvent {
  key: string
  preventDefault: () => void
  stopPropagation?: () => void
}

// react-native-web hands the raw DOM KeyboardEvent to View.onKeyDown; parse it
// at the boundary instead of trusting untyped props downstream.
const isListFocusKeyEvent = (event: unknown): event is ListFocusKeyEvent => {
  if (typeof event !== 'object' || event === null) return false
  if (!('key' in event) || !('preventDefault' in event)) return false

  return typeof event.key === 'string' && typeof event.preventDefault === 'function'
}
// A handled key belongs to the list: window-level player shortcuts (seek, Space)
// must not also act on it while the list owns the keyboard.
const consumeKeyEvent = (event: ListFocusKeyEvent) => event.stopPropagation?.()

interface ListFocusElementBindings {
  highlighted: boolean
  onFocus: () => void
  tabIndex: -1 | 0
}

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
  const enter = useAction(model.enter)
  const exit = useAction(model.exit)
  const moveNext = useAction(model.moveNext)
  const movePrev = useAction(model.movePrev)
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

  // Tab hands the list back to the page: only the roved element stays tabbable,
  // so native Tab order leaves the list on its own once the gate is dropped.
  const handleContainerKeyDown = (event: unknown) => {
    if (Platform.OS !== 'web') return

    if (!isListFocusKeyEvent(event)) return

    if (event.key === ENTER_KEY) {
      if (isEntered) exit()
      else enter()
      consumeKeyEvent(event)

      return
    }

    if (!isEntered) return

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
      highlighted: isEntered && focusedIndex === elementIndex,
      // Entry starts the rove on the element that actually gained focus: a
      // mouse click can land on any row, and Tab on the first one.
      onFocus: () => {
        if (!isEntered) enter(elementIndex)
      },
      tabIndex: isRoved ? 0 : -1,
    }
  }

  return {
    containerProps: { onKeyDown: handleContainerKeyDown, ref: containerRef },
    getElementBindings,
  }
}
