import { useEffect } from 'react'
import { BackHandler } from 'react-native'
import { ctx } from '../reatom-ctx'
import { isDpadNavigationPlatform } from '../tv/isDpadNavigationPlatform'
import { type ListFocusModel } from './createListFocusModel'

/**
 * Hardware-Back layer of one list instance on D-pad platforms: while the list
 * owns D-pad focus, Back leaves the list and is consumed; otherwise the event
 * falls through to the player cascade and the router.
 *
 * Android routes hardware-keyboard Back to the native focus engine the same way
 * on a TV and on a phone or tablet, so an entered list exits identically there.
 * A touch phone only ever enters the list through OK/Enter on the focused
 * container (its list owns every touch), so the layer is inert there; web and
 * iOS keep their own navigation paths.
 * @param model - Focus model of the list this layer guards.
 */
export const useDpadListFocusBack = (model: ListFocusModel) => {
  const { enteredAtom, exit } = model

  useEffect(() => {
    if (!isDpadNavigationPlatform()) return

    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!ctx.get(enteredAtom)) return false

      exit(ctx)

      return true
    })

    return () => listener.remove()
  }, [enteredAtom, exit])
}
