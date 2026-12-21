import { useAtom } from '@reatom/npm-react'
import { type ListFocusModel } from 'shared/lib/list-navigation'
import { FULLSCREEN_QUEUE_HINTS, ListFocusHintChip } from 'shared/ui'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'

/**
 * Hint chip of the fullscreen inline queue: rendered only while the queue is
 * the shown playlist pose (`showPlaylistAtom`), so a hidden or collapsing queue
 * never paints its chip. Pose-based gating mirrors the search page blocks.
 * @param props - The queue's focus model.
 * @param props.model - Focus model of the inline queue.
 */
export const PlaylistInlineHintChip = ({ model }: { model: ListFocusModel }) => {
  const [isShown] = useAtom(showPlaylistAtom)
  if (!isShown) return null

  return <ListFocusHintChip model={model} clampTarget='player' webHints={FULLSCREEN_QUEUE_HINTS} />
}
