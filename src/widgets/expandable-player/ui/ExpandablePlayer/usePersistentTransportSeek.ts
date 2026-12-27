import { atom } from '@reatom/framework'
import { useAtom } from '@reatom/npm-react'
import { durationAtom, positionAtom, usePlayer, useSeekControls } from 'entities/player'

// Static stand-in while collapsed, so playback position ticks cannot re-render
// the persistent transport (and through it the mini-pill layer).
const COLLAPSED_POSITION_ATOM = atom(0, 'persistentTransportCollapsedPositionAtom')

/**
 * Long-press seek handlers for the persistent transport's prev/next buttons.
 * Subscribes to the live position only while the fullscreen player is open.
 * @param isExpanded - Whether the fullscreen player is open.
 */
export const usePersistentTransportSeek = (isExpanded: boolean) => {
  const [duration] = useAtom(durationAtom)
  const [position] = useAtom(isExpanded ? positionAtom : COLLAPSED_POSITION_ATOM)
  const { seekTo } = usePlayer()
  const { startSeek, stopSeek } = useSeekControls({ duration, position, seekTo })

  return { startSeek, stopSeek }
}
