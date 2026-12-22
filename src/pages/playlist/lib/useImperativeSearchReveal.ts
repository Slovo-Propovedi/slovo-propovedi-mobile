import { useAction } from '@reatom/npm-react'
import { useCallback } from 'react'
import { type SharedValue, withTiming } from 'react-native-reanimated'
import { resetPlaylistSearchQuery } from '../model'
import { collapseSearchPill } from './collapseSearchPill'
import { SEARCH_PILL_HEIGHT, SEARCH_PILL_SETTLE_CONFIG } from './searchPillStretch'

interface ImperativeSearchRevealParams {
  /** Frozen content translation, settled back to rest on close. */
  contentPull: SharedValue<number>
  /** Whether the playlist has no sermons; there is nothing to search then. */
  isListEmpty: boolean
  /** Whether the field stays permanently visible (non-touch platforms). */
  isPillPinned: boolean
  /** Whether the pill reveal is committed. */
  isRevealed: SharedValue<boolean>
  /** Rendered pill height: 0 hidden, animated to full on open. */
  revealHeight: SharedValue<number>
  /** JS-side visible flag setter. */
  setVisible: (isVisible: boolean) => void
}

/**
 * Imperative open/close of the search pill, the keyboard, D-pad and hardware-Back
 * entry points to the field. Open reuses the pull gesture's completion pose — the
 * shape grows from zero height and the visible flag turns the field interactive —
 * without pulling the content, so the field appears over the cover where it rests.
 * Close is the same settle path as the scroll and empty-list collapses: the field
 * snaps shut at once while the frozen hero and rows return to rest, and the query
 * is reset with it, so a closed search never keeps a filter behind.
 * @param params - Pill shared state and the JS-side visible flag setter.
 * @param params.contentPull - Frozen content translation, settled on close.
 * @param params.isListEmpty - Whether the playlist has no sermons.
 * @param params.isPillPinned - Whether the field stays permanently visible.
 * @param params.isRevealed - Whether the pill reveal is committed.
 * @param params.revealHeight - Rendered pill height, grown on open.
 * @param params.setVisible - JS-side visible flag setter.
 * @returns Stable open/close callbacks for the owning header hook.
 */
export const useImperativeSearchReveal = ({
  contentPull,
  isListEmpty,
  isPillPinned,
  isRevealed,
  revealHeight,
  setVisible,
}: ImperativeSearchRevealParams) => {
  const resetSearchQuery = useAction(resetPlaylistSearchQuery)

  const openSearch = useCallback(() => {
    if (isListEmpty || isRevealed.value) return

    // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: intentional .value mutation in an event callback
    isRevealed.value = true
    // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: intentional .value mutation in an event callback
    revealHeight.value = withTiming(SEARCH_PILL_HEIGHT, SEARCH_PILL_SETTLE_CONFIG)
    setVisible(true)
  }, [isListEmpty, isRevealed, revealHeight, setVisible])

  const closeSearch = useCallback(() => {
    if (!isRevealed.value) return

    resetSearchQuery()
    if (isPillPinned) return
    collapseSearchPill({ contentPull, isRevealed, revealHeight })
    setVisible(false)
  }, [contentPull, isPillPinned, isRevealed, resetSearchQuery, revealHeight, setVisible])

  return { closeSearch, openSearch }
}
