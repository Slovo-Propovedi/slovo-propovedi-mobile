import { useEffect } from 'react'

/**
 * Fires the queue auto-scroll once both halves are true: the list has a real
 * frame and the morph flight is over. An already-open queue remounts settled, so
 * its first layout is enough; an opening one waits for the flight to land.
 * @param params - Layout/settle gates and the auto-scroll trigger.
 * @param params.isLaidOut - Whether the list has a real frame.
 * @param params.isListSettled - Whether the morph landed on the list side.
 * @param params.scrollToCurrent - The auto-scroll trigger.
 */
export const usePlaylistInlineAutoScroll = ({
  isLaidOut,
  isListSettled,
  scrollToCurrent,
}: {
  isLaidOut: boolean
  isListSettled: boolean
  scrollToCurrent: () => void
}) => {
  useEffect(() => {
    if (!isLaidOut || !isListSettled) return
    scrollToCurrent()
  }, [isLaidOut, isListSettled, scrollToCurrent])
}
