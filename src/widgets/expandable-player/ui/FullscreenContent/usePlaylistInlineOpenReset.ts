import { useLayoutEffect } from 'react'
import { type SharedValue } from 'react-native-reanimated'

interface QueueScrollHandle {
  scrollToOffset: (params: { animated?: boolean; offset: number }) => void
}

/**
 * Rest states the pre-mounted queue list when the queue opens: resets the
 * native offset to the top and clears the shared scroll hand-off channel, so a
 * reopen after a scrolled close starts honestly from the compact header.
 * @param listRef - Handle of the mounted queue list.
 * @param scrollY - Live queue scroll offset shared with the persistent layers.
 * @param isOpen - Whether the queue is the open surface.
 */
export const usePlaylistInlineOpenReset = (
  listRef: React.RefObject<null | QueueScrollHandle>,
  scrollY: SharedValue<number>,
  isOpen: boolean,
) => {
  // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: intentional reset on queue open
  useLayoutEffect(() => {
    if (!isOpen) return
    // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: intentional reset on queue open
    scrollY.value = 0
    listRef.current?.scrollToOffset({ animated: false, offset: 0 })
  }, [isOpen, listRef, scrollY])
}
