import { useAction, useAtom } from '@reatom/npm-react'
import { useCallback, useRef } from 'react'
import { currentAudioAtom, isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { nextBarCollapsedState, setBarCollapsed } from 'shared/ui/layout'

/**
 * Bar-collapse driver of the my-playlists drag list: DraggableFlatList owns its
 * internal animated `onScroll`, so the crossing quantization runs off its
 * JS-thread `onScrollOffsetChange` callback.
 * @returns Offset handler that collapses/expands the bar on threshold crossings.
 */
export const useMyPlaylistsBarCollapse = () => {
  const [isPlayerExpanded] = useAtom(isPlayerExpandedAtom)
  const [currentAudio] = useAtom(currentAudioAtom)
  const applyBarCollapsed = useAction(setBarCollapsed)
  const wasBarCollapsedRef = useRef(false)

  return useCallback(
    (offsetY: number) => {
      // Deliberately not useIsBarCollapseSuspended: search lives on its own tab
      // now, so the bar can never be suspended by search on this screen.
      if (isPlayerExpanded || currentAudio === null) return

      const nextCollapsed = nextBarCollapsedState(offsetY, wasBarCollapsedRef.current)
      if (nextCollapsed === null) return

      wasBarCollapsedRef.current = nextCollapsed
      applyBarCollapsed(nextCollapsed)
    },
    [applyBarCollapsed, currentAudio, isPlayerExpanded],
  )
}
