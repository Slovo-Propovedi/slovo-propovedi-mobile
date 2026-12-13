import { useEffect } from 'react'
import { BackHandler } from 'react-native'
import { ctx } from '../reatom-ctx'
import { isTVPlatform } from '../tv/isTVPlatform'
import { type ListFocusModel } from './createListFocusModel'

/**
 * TV hardware-Back layer of one list instance: while the list owns D-pad focus,
 * Back leaves the list and is consumed; otherwise the event falls through to the
 * player cascade and the router.
 * @param model - Focus model of the list this layer guards.
 */
export const useTvListFocusBack = (model: ListFocusModel) => {
  const { enteredAtom, exit } = model

  useEffect(() => {
    // Phones and web have no D-pad list entry to leave.
    if (!isTVPlatform()) return

    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!ctx.get(enteredAtom)) return false

      exit(ctx)

      return true
    })

    return () => listener.remove()
  }, [enteredAtom, exit])
}
