import { useAction, useAtom } from '@reatom/npm-react'
import { useEffect, useMemo, useRef } from 'react'
import { Platform } from 'react-native'
import { createListFocusModel } from './createListFocusModel'

const ENTER_KEY = 'Tab'
const NEXT_KEY = 'ArrowDown'
const PREVIOUS_KEY = 'ArrowUp'

// The hook is the web wiring layer; the model stays platform-neutral. Keys only
// rove the model state: list wrappers receive every change through
// `onFocusedIndexChange` and own scrolling (and any DOM focus follow) there.
interface ListFocusKeyEvent {
  key: string
  preventDefault: () => void
}

// react-native-web hands the raw DOM KeyboardEvent to View.onKeyDown; parse it
// at the boundary instead of trusting untyped props downstream.
const isListFocusKeyEvent = (event: unknown): event is ListFocusKeyEvent => {
  if (typeof event !== 'object' || event === null) return false
  if (!('key' in event) || !('preventDefault' in event)) return false

  return typeof event.key === 'string' && typeof event.preventDefault === 'function'
}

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

  const onFocusedIndexChangeRef = useRef(onFocusedIndexChange)
  useEffect(() => {
    onFocusedIndexChangeRef.current = onFocusedIndexChange
  })

  useEffect(() => {
    if (!isEntered) return
    onFocusedIndexChangeRef.current?.(focusedIndex)
  }, [isEntered, focusedIndex])

  // Tab hands the list back to the page: the next Tab lands on the element
  // after the list. Only the roved element stays tabbable, so native Tab order
  // leaves the list on its own once the gate is dropped.
  const handleContainerKeyDown = (event: unknown) => {
    if (Platform.OS !== 'web') return

    if (!isListFocusKeyEvent(event)) return

    if (event.key === ENTER_KEY) {
      if (isEntered) exit()
      else enter()

      return
    }

    if (!isEntered) return

    if (event.key === NEXT_KEY) {
      event.preventDefault()
      moveNext()

      return
    }

    if (event.key === PREVIOUS_KEY) {
      event.preventDefault()
      movePrev()
    }
  }

  const getElementBindings = (elementIndex: number): ListFocusElementBindings => {
    // Outside the list the first element stays the single entry tab stop;
    // inside it only the roved element does.
    const isRoved = isEntered ? focusedIndex === elementIndex : elementIndex === 0

    return {
      highlighted: isEntered && focusedIndex === elementIndex,
      onFocus: () => {
        if (!isEntered) enter()
      },
      tabIndex: isRoved ? 0 : -1,
    }
  }

  return {
    containerProps: { onKeyDown: handleContainerKeyDown },
    getElementBindings,
  }
}
