import { useCallback, useRef } from 'react'

/**
 * Drag/momentum guards of the inline queue: report whether the user's finger
 * or fling currently owns the offset. The shared list-focus rove consults this
 * probe so its programmatic scroll never fights a gesture; the pager pull
 * gesture reads the shared scroll value instead.
 */
export const usePlaylistInlineScrollGuards = () => {
  const isDraggingRef = useRef(false)
  const isMomentumRef = useRef(false)

  const handleDragStart = useCallback(() => {
    isDraggingRef.current = true
  }, [])
  const handleDragEnd = useCallback(() => {
    isDraggingRef.current = false
  }, [])
  const handleMomentumStart = useCallback(() => {
    isMomentumRef.current = true
  }, [])
  const handleMomentumEnd = useCallback(() => {
    isMomentumRef.current = false
  }, [])
  const isUserScrolling = useCallback(() => isDraggingRef.current || isMomentumRef.current, [])

  return { handleDragEnd, handleDragStart, handleMomentumEnd, handleMomentumStart, isUserScrolling }
}
