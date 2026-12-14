import { type RefObject, useEffect, useRef, useState } from 'react'
import { type ViewInstance } from 'react-native'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'

/**
 * TV focus lifecycle of one menu: arms the one-shot preferred focus after the
 * first non-empty layout, and returns focus to the invoking trigger when the
 * menu closes. Inert off TV, so touch and web stay unchanged.
 * @param params - Current visibility and the trigger ref to restore focus to.
 * @param params.returnFocusRef - Menu trigger view focused again after close.
 * @param params.visible - Whether the menu is open.
 * @returns Whether the menu is on TV, the armed focus flag and the layout hook.
 */
export const useTvMenuFocus = ({
  returnFocusRef,
  visible,
}: {
  returnFocusRef?: RefObject<null | ViewInstance>
  visible: boolean
}) => {
  const isTV = isTVPlatform()
  const [wasVisible, setWasVisible] = useState(visible)
  const [isFocusReady, setFocusReady] = useState(false)
  const wasVisibleRef = useRef(false)

  // A fresh open starts without the one-shot preferred focus; the first layout
  // arms it so the native view tree exists before requestFocus runs.
  if (wasVisible !== visible) {
    setWasVisible(visible)
    if (!visible) setFocusReady(false)
  }

  useEffect(() => {
    const wasVisiblePreviously = wasVisibleRef.current
    wasVisibleRef.current = visible
    if (visible || !wasVisiblePreviously || !isTV) return
    requestNativeFocus(returnFocusRef?.current)
  }, [isTV, returnFocusRef, visible])

  const markMenuLaidOut = (height: number) => {
    if (!isTV || !visible || isFocusReady || height <= 0) return
    setFocusReady(true)
  }

  return { isFocusReady, isTV, markMenuLaidOut }
}
