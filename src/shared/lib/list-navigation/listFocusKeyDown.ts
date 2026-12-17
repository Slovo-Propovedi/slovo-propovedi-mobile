import {
  consumeKeyEvent,
  isListFocusKeyEvent,
  NEXT_KEY,
  PREVIOUS_KEY,
  TAB_KEY,
} from './listFocusKeyEvent'

/**
 * Web keydown mapping of one roving list: Tab leaves the list as a single step
 * (the roving stop never exposes the remaining rows), ArrowDown/Up walk the
 * flat rove and escape through the page chain at the outer boundaries. Keys
 * steer an entered list only: the container also hosts header controls whose
 * Tab bubbles here, while entry is the entry row's own focus.
 * @param params - Key event, rove state and model actions.
 * @param params.event - Bubbled container keydown.
 * @param params.isEntered - Whether a row currently holds focus.
 * @param params.focusedIndex - Current flat roved ordinal.
 * @param params.elementCount - Flat roving element count.
 * @param params.exit - Leaves the list.
 * @param params.moveNext - Walks to the next flat stop.
 * @param params.movePrev - Walks to the previous flat stop.
 * @param params.onTabExit - Moves DOM focus out of the list; true when it moved.
 * @param params.onEscapeUp - Moves focus to the element above the list; true when it moved.
 * @param params.onEscapeDown - Moves focus to the element below the list; true when it moved.
 */
export const handleListFocusKeyDown = ({
  elementCount,
  event,
  exit,
  focusedIndex,
  isEntered,
  moveNext,
  movePrev,
  onEscapeDown,
  onEscapeUp,
  onTabExit,
}: {
  elementCount: number
  event: unknown
  exit: () => void
  focusedIndex: number
  isEntered: boolean
  moveNext: () => void
  movePrev: () => void
  onEscapeDown?: () => boolean
  onEscapeUp?: () => boolean
  onTabExit?: (shiftKey: boolean) => boolean
}): void => {
  if (!isListFocusKeyEvent(event)) return
  if (!isEntered) return

  if (event.key === TAB_KEY) {
    const moved = onTabExit?.(event.shiftKey) === true
    exit()
    if (moved) event.preventDefault()
    consumeKeyEvent(event)

    return
  }

  if (event.key === NEXT_KEY) {
    event.preventDefault()
    consumeKeyEvent(event)
    if (focusedIndex < elementCount - 1) {
      moveNext()

      return
    }
    if (onEscapeDown?.() === true) exit()

    return
  }

  if (event.key === PREVIOUS_KEY) {
    event.preventDefault()
    consumeKeyEvent(event)
    if (focusedIndex > 0) {
      movePrev()

      return
    }
    if (onEscapeUp?.() === true) exit()
  }
}
