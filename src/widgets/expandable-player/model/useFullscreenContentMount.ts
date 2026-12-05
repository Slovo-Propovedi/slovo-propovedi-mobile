import { useEffect, useState } from 'react'
import { AppState, type AppStateStatus } from 'react-native'
import { COLLAPSE_DURATION_MS } from './expandDurations'

/**
 * Tracks whether the fullscreen content should stay mounted.
 *
 * The flag is derived DURING RENDER (`expanded || preMounted || graceMounted`),
 * so the commit that flips `expanded` already carries the content — a
 * useState(false) + useEffect pair mounted it one commit late. `preMounted`
 * covers an active mini drag before the atom flips, and is cleared by its owner
 * (gesture cancel, atom take-over, AppState snap) — a sticky flag would mount
 * the content at collapsed rest (Issue #100). Only the expand→collapse edge
 * keeps the content mounted through the animation, then unmounts it after
 * COLLAPSE_DURATION_MS; re-expanding inside that window cancels the unmount.
 * @param expanded Whether the player is currently expanded.
 * @param preMounted Whether a drag pre-mounted the content ahead of the flip.
 * @param onPreMountConsumed Clears the owner's preMounted flag once expanded
 * absorbs the mount or AppState resumes.
 */
export const useFullscreenContentMount = (
  expanded: boolean,
  preMounted = false,
  onPreMountConsumed?: () => void,
): boolean => {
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

  // `expanded` absorbs a live drag pre-mount: clear the owner's flag so a later
  // collapse cannot find it still set (Issue #100: unmounted at collapsed rest).
  useEffect(() => {
    if (!expanded || !preMounted) return
    onPreMountConsumed?.()
  }, [expanded, onPreMountConsumed, preMounted])

  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState !== 'active') return
      setIsGraceMounted(false)
      if (preMounted) onPreMountConsumed?.()
    }

    const subscription = AppState.addEventListener('change', handleAppStateChange)

    return () => {
      subscription.remove()
    }
  }, [onPreMountConsumed, preMounted])

  return expanded || preMounted || isGraceMounted
}
