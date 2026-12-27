import { router } from 'expo-router'
import { useEffect } from 'react'
import { BackHandler } from 'react-native'
import { closePlayerSheetAction, isPlayerExpandedAtom } from 'entities/player'
import { ctx } from 'shared/lib/reatom-ctx'
import { isDpadNavigationPlatform } from 'shared/lib/tv'
import { exitInlineListFocus, inlineListFocusEnteredAtom } from '../model/inlineListFocusAtom'
import { requestExpandFocusOnKeyboardClose } from '../model/playerFocusRequest'
import { queuePagerPageAtom, resetQueuePagerToQueue } from '../model/queuePagerState'
import { showDetailsAtom } from '../model/showDetailsAtom'
import { showMenuAtom } from '../model/showMenuAtom'
import { showPlaylistAtom } from '../model/showPlaylistAtom'
import { showSoundSettingsAtom } from '../model/showSoundSettingsAtom'

// Hardware-back cascade of the fullscreen player, topmost layer first: details →
// menu → sound settings → inline list focus (D-pad platforms) → history page →
// playlist → expanded player → router history. The list-focus layer leaves the queue's
// D-pad focus before the playlist view returns to the cover; on a touch phone
// and on web (no keyboard D-pad entry) it is inert. The search route owns no
// layer here: back on `/search` walks the router history (to the previous tab),
// and the route-leave reset clears the search session.
const handleHardwareBack = (): boolean => {
  const currentShowDetails = ctx.get(showDetailsAtom)
  const currentShowMenu = ctx.get(showMenuAtom)
  const currentShowSoundSettings = ctx.get(showSoundSettingsAtom)
  const currentShowPlaylist = ctx.get(showPlaylistAtom)
  const currentInlineListEntered = isDpadNavigationPlatform() && ctx.get(inlineListFocusEnteredAtom)
  const currentIsPlayerExpanded = ctx.get(isPlayerExpandedAtom)
  const canGoBack = router.canGoBack()

  if (currentShowDetails) {
    void ctx.schedule(() => {
      showDetailsAtom(ctx, false)
    })
    return true
  }

  if (currentShowMenu) {
    void ctx.schedule(() => {
      showMenuAtom(ctx, false)
    })
    return true
  }

  if (currentShowSoundSettings) {
    void ctx.schedule(() => {
      showSoundSettingsAtom(ctx, false)
    })
    return true
  }

  if (currentInlineListEntered) {
    void ctx.schedule(() => {
      exitInlineListFocus(ctx)
    })
    return true
  }

  if (currentShowPlaylist && ctx.get(queuePagerPageAtom) === 'history') {
    void ctx.schedule(() => {
      resetQueuePagerToQueue(ctx, true)
    })
    return true
  }

  if (currentShowPlaylist) {
    void ctx.schedule(() => {
      resetQueuePagerToQueue(ctx, false)
      showPlaylistAtom(ctx, false)
    })
    return true
  }

  if (currentIsPlayerExpanded) {
    void ctx.schedule(() => {
      // Collapsing the player resets the queue flag so a later expand starts
      // from the cover instead of reopening a stale queue.
      resetQueuePagerToQueue(ctx, false)
      showPlaylistAtom(ctx, false)
      requestExpandFocusOnKeyboardClose(ctx)
      void closePlayerSheetAction(ctx)
    })
    return true
  }

  if (canGoBack) {
    router.back()
    return true
  }

  return false
}

// The subscription lives only while the player is expanded — an ORDERING
// contract, not a state gate. expo-router's NavigationContainer registers its
// own hardware-back layer from an ancestor effect at app mount, and React Native
// delivers the newest subscription first; an app-lifetime registration would sit
// below that layer, so every route with history would pop before any player
// layer was reached. Attaching on expansion puts the cascade above the
// navigator's layer (the same trick the page lists use), while the atoms are
// still read at event time.
export const useHardwareBackCascade = () => {
  useEffect(() => {
    let listener: { remove: () => void } | null = null
    const detach = () => {
      listener?.remove()
      listener = null
    }
    const sync = (isExpanded: boolean) => {
      if (isExpanded && listener === null) {
        listener = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack)
        return
      }

      if (!isExpanded) detach()
    }

    // Fires immediately with the current value, so an already-expanded player
    // gets its layer without waiting for a transition.
    const unsubscribe = ctx.subscribe(isPlayerExpandedAtom, sync)

    return () => {
      unsubscribe()
      detach()
    }
  }, [])
}
