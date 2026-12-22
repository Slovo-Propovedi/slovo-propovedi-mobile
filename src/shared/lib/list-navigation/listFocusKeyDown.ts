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
 * flat rove and wrap at the outer boundaries (Down on the last stop goes to
 * the first, Up on the first goes to the last; arrows never leave the list and
 * never scroll the page; only Tab/Shift+Tab and the page cycle wrap exit). Keys
 * steer an entered list only: the container also hosts header controls whose
 * Tab bubbles here, while entry is the entry row's own focus.
 * @param params - Key event, rove state and model actions.
 * @param params.event - Bubbled container keydown.
 * @param params.isEntered - Whether a row currently holds focus.
 * @param params.exit - Leaves the list.
 * @param params.moveNext - Walks to the next flat stop (wrapping at the end).
 * @param params.movePrev - Walks to the previous flat stop (wrapping at the start).
 * @param params.onTabExit - Moves DOM focus out of the list; true when it moved.
 * @param params.tabThrough - Leaves Tab to the page cycle instead of exiting the list.
 */
export const handleListFocusKeyDown = ({
  event,
  exit,
  isEntered,
  moveNext,
  movePrev,
  onTabExit,
  tabThrough = false,
}: {
  event: unknown
  exit: () => void
  isEntered: boolean
  moveNext: () => void
  movePrev: () => void
  onTabExit?: (shiftKey: boolean) => boolean
  tabThrough?: boolean
}): void => {
  if (!isListFocusKeyEvent(event)) return
  if (!isEntered) return
  // Tab-through items keep every element as a native tab stop: the page cycle
  // walks them, so the list leaves Tab untouched instead of exiting as a block.
  if (tabThrough && event.key === TAB_KEY) return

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
    moveNext()

    return
  }

  if (event.key === PREVIOUS_KEY) {
    event.preventDefault()
    consumeKeyEvent(event)
    movePrev()
  }
}
