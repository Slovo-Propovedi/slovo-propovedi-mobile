import { router } from 'expo-router'
import { useEffect } from 'react'
import { BackHandler } from 'react-native'
import { closePlayerSheetAction, isPlayerExpandedAtom } from 'entities/player'
import { ctx } from 'shared/lib/reatom-ctx'
import { isDpadNavigationPlatform } from 'shared/lib/tv'
import { exitInlineListFocus, inlineListFocusEnteredAtom } from '../model/inlineListFocusAtom'
import { showDetailsAtom } from '../model/showDetailsAtom'
import { showMenuAtom } from '../model/showMenuAtom'
import { showPlaylistAtom } from '../model/showPlaylistAtom'
import { showSoundSettingsAtom } from '../model/showSoundSettingsAtom'

// Hardware-back cascade, topmost layer first: details → menu → sound
// settings → inline list focus (D-pad platforms) → playlist → expanded player →
// router history. The list-focus layer leaves the queue's D-pad focus before the
// playlist view returns to the cover; on a touch phone and on web (no keyboard
// D-pad entry) it is inert. The search route owns no layer here: back on
// `/search` walks the router history (to the previous tab), and the route-leave
// reset clears the search session.
export const useHardwareBackCascade = () => {
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      const currentShowDetails = ctx.get(showDetailsAtom)
      const currentShowMenu = ctx.get(showMenuAtom)
      const currentShowSoundSettings = ctx.get(showSoundSettingsAtom)
      const currentShowPlaylist = ctx.get(showPlaylistAtom)
      const currentInlineListEntered =
        isDpadNavigationPlatform() && ctx.get(inlineListFocusEnteredAtom)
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

      if (currentShowPlaylist) {
        void ctx.schedule(() => {
          showPlaylistAtom(ctx, false)
        })
        return true
      }

      if (currentIsPlayerExpanded) {
        void ctx.schedule(() => {
          void closePlayerSheetAction(ctx)
        })
        return true
      }

      if (canGoBack) {
        router.back()
        return true
      }

      return false
    })

    return () => listener.remove()
  }, [])
}
