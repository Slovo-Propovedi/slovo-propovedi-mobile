import { useEffect } from 'react'
import { BackHandler } from 'react-native'
import { isDpadNavigationPlatform, isNonTouchPlatform } from 'shared/lib/tv'

/**
 * Hardware-Back layer of the playlist search pill on D-pad platforms. It is
 * registered only while the pill is open, so it joins the BackHandler stack
 * after the list's own always-mounted layer and Android's reverse-order
 * dispatch reaches it first: the first Back collapses the search, the next one
 * leaves an entered list. A collapsed pill owns no layer and Back falls through
 * to the player cascade and the router.
 * @param isSearchVisible - Whether the pill currently owns the screen.
 * @param closeSearch - Collapses the pill, resets its query and returns focus
 *   to the content.
 */
export const usePlaylistSearchBack = (isSearchVisible: boolean, closeSearch: () => void) => {
  useEffect(() => {
    if (!isDpadNavigationPlatform() || isNonTouchPlatform() || !isSearchVisible) return

    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      closeSearch()

      return true
    })

    return () => listener.remove()
  }, [closeSearch, isSearchVisible])
}
