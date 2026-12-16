import { useAtom } from '@reatom/npm-react'
import { useEffect, useRef } from 'react'
import { type FlatList } from 'react-native'
import { type ListFocusModel } from 'shared/lib/list-navigation'
import { type QueueItem } from './playlistQueueData'

/**
 * Scroll symmetry of the inline queue: leaving the entered queue scrolls the
 * sheet back to its top (cover, title and current-sermon block visible — the
 * opening presentation) while native focus stays on the container. Re-entering
 * resumes at the last focused sermon through the focus model's remembered
 * ordinal; the list itself keeps the native focus scroll.
 * @param model - Focus model of the mounted queue.
 * @param listRef - The queue's list handle.
 */
export const usePlaylistInlineExitScroll = (
  model: ListFocusModel,
  listRef: React.RefObject<FlatList<QueueItem> | null>,
) => {
  const [isEntered] = useAtom(model.enteredAtom)
  const wasEnteredRef = useRef(isEntered)

  useEffect(() => {
    const wasEntered = wasEnteredRef.current
    wasEnteredRef.current = isEntered
    if (!wasEntered || isEntered) return

    listRef.current?.scrollToOffset({ animated: false, offset: 0 })
  }, [isEntered, listRef])
}
