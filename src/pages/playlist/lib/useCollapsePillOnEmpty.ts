import { useEffect } from 'react'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { collapseSearchPill } from './collapseSearchPill'

interface CollapsePillOnEmptyParams {
  contentPull: SharedValue<number>
  isListEmpty: boolean
  isPillPinned: boolean
  isRevealed: SharedValue<boolean>
  revealHeight: SharedValue<number>
  setVisible: (isVisible: boolean) => void
}

/**
 * Mirrors the empty-list flag into a worklet shared value — the pull gesture
 * reads it on the UI thread — and collapses an already open pill the moment the
 * playlist empties, since there is nothing left to search.
 * @param params - The empty-list flag and the pill collapse state.
 * @param params.contentPull - Frozen content translation, settled to rest.
 * @param params.isListEmpty - Whether the playlist has no sermons.
 * @param params.isPillPinned - Whether the field stays permanently visible.
 * @param params.isRevealed - Whether the pill reveal is committed.
 * @param params.revealHeight - Rendered pill height, snapped to zero.
 * @param params.setVisible - JS-side visible flag setter.
 * @returns The empty-list mirror read by the pull gesture worklet.
 */
export const useCollapsePillOnEmpty = ({
  contentPull,
  isListEmpty,
  isPillPinned,
  isRevealed,
  revealHeight,
  setVisible,
}: CollapsePillOnEmptyParams): SharedValue<boolean> => {
  const isListEmptySv = useSharedValue(isListEmpty)

  useEffect(() => {
    isListEmptySv.value = isListEmpty
    // Only an already open pill needs collapsing; a list that mounts empty has
    // nothing to retract and must not schedule a settle animation.
    if (!isListEmpty || !isRevealed.value || isPillPinned) return

    collapseSearchPill({ contentPull, isRevealed, revealHeight })
    setVisible(false)
  }, [contentPull, isListEmpty, isListEmptySv, isPillPinned, isRevealed, revealHeight, setVisible])

  return isListEmptySv
}
