import {
  consumeKeyEvent,
  ENTER_KEY,
  isListFocusKeyEvent,
  NEXT_KEY,
  PREVIOUS_KEY,
} from './listFocusKeyEvent'

/**
 * Web keydown mapping of one entered list: Enter leaves (Shift+Enter is the
 * backward exit whose landing must stay outside), ArrowDown/Up walk the flat
 * rove. Keys steer an entered list only: the container also hosts header
 * controls whose Tab bubbles here, while entry is the entry element's own focus.
 * @param params - Key event, entry state and model actions.
 * @param params.event - Bubbled container keydown.
 * @param params.isEntered - Whether the list currently holds focus.
 * @param params.exit - Leaves the list.
 * @param params.moveNext - Walks to the next flat stop.
 * @param params.movePrev - Walks to the previous flat stop.
 * @param params.suppressNextEntryFocus - Arms the backward-exit landing guard.
 */
export const handleListFocusKeyDown = ({
  event,
  exit,
  isEntered,
  moveNext,
  movePrev,
  suppressNextEntryFocus,
}: {
  event: unknown
  exit: () => void
  isEntered: boolean
  moveNext: () => void
  movePrev: () => void
  suppressNextEntryFocus: () => void
}): void => {
  if (!isListFocusKeyEvent(event)) return
  if (!isEntered) return

  if (event.key === ENTER_KEY) {
    if (event.shiftKey) {
      exit()
      suppressNextEntryFocus()
    } else exit()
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
