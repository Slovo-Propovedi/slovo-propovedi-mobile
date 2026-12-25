import { useEffect, useState } from 'react'
import { AppState, type AppStateStatus } from 'react-native'
import { COLLAPSE_DURATION_MS } from './expandDurations'

/**
 * Tracks whether the fullscreen content should stay mounted.
 *
 * The flag is derived DURING RENDER (`expanded || graceMounted`), so the
 * commit that flips `expanded` already carries the content — a
 * useState(false) + useEffect pair mounted it one commit late. Content mounts
 * only on that expand commit and stays through the collapse animation, then
 * unmounts after COLLAPSE_DURATION_MS (re-expanding inside that window cancels
 * the unmount). Nothing mounts mid-gesture: a mini drag keeps the sheet layers
 * (background, cover, edge fades) mounted from the first commit and the
 * fullscreen content joins on release.
 * @param expanded Whether the player is currently expanded.
 */
export const useFullscreenContentMount = (expanded: boolean): boolean => {
  const [isGraceMounted, setIsGraceMounted] = useState(false)
  // Render-time edge detection: the collapse keep-mounted flag must land in the
  // SAME commit as the flip, otherwise the collapsing content would vanish for
  // one commit and flash back. React's derived-state pattern re-renders before
  // paint, so no inconsistent frame is committed.
  const [wasExpanded, setWasExpanded] = useState(expanded)
  if (wasExpanded !== expanded) {
    setWasExpanded(expanded)
    if (!expanded) setIsGraceMounted(true)
  }

  useEffect(() => {
    if (expanded || !isGraceMounted) return
    const unmountTimer = setTimeout(() => setIsGraceMounted(false), COLLAPSE_DURATION_MS)

    return () => clearTimeout(unmountTimer)
  }, [expanded, isGraceMounted])

  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState !== 'active') return
      setIsGraceMounted(false)
    }

    const subscription = AppState.addEventListener('change', handleAppStateChange)

    return () => {
      subscription.remove()
    }
  }, [])

  return expanded || isGraceMounted
}
