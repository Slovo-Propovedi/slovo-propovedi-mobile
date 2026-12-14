import { useAtom } from '@reatom/npm-react'
import { type ListFocusModel } from '../list-navigation/createListFocusModel'
import { isTVPlatform } from '../tv/isTVPlatform'

/**
 * Whether the list's native scroll view may scroll (and therefore hold focus).
 *
 * On a TV (non-touch) the native ScrollView is focusable by AOSP default, so
 * while the list is unentered it would steal focus from the container, scroll
 * the content with the D-pad arrows and swallow OK (ScrollView does not handle
 * ENTER). Disabling scrolling also clears the native `isFocusable` flag in
 * ReactScrollViewManager, until the container enters the list. Outside TV the
 * scroll view never fights the gate and touch scrolling must stay available.
 * @param model - Focus model of the gated list.
 * @returns True while the list may scroll.
 */
export const useListScrollEnabled = (model: ListFocusModel): boolean => {
  const [isEntered] = useAtom(model.enteredAtom)

  return !(isTVPlatform() && !isEntered)
}
