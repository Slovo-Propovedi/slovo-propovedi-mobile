import { type RefObject, useEffect } from 'react'
import { type ViewInstance } from 'react-native'
import { type AnchorRect, measureAnchorRect } from './anchorRect'

/**
 * On window resize the button may move: re-measure it while the menu is open
 * to keep the menu anchored (position clamps keep it in the viewport).
 * @param params - Anchor ref, rect setter, resize tick and window dimensions.
 * @param params.anchorRef - Ref of the trigger node (measured in window coords).
 * @param params.setAnchorRect - Adopts the fresh anchor rect.
 * @param params.tick - Viewport sync tick that re-triggers the measurement.
 * @param params.visible - Whether the menu is open.
 * @param params.windowHeight - Window height in px.
 * @param params.windowWidth - Window width in px.
 */
export const useMenuAnchorResync = ({
  anchorRef,
  setAnchorRect,
  tick,
  visible,
  windowHeight,
  windowWidth,
}: {
  anchorRef?: RefObject<null | ViewInstance>
  setAnchorRect: (rect: AnchorRect) => void
  tick: number
  visible: boolean
  windowHeight: number
  windowWidth: number
}): void => {
  useEffect(() => {
    if (!visible || !anchorRef?.current) return
    measureAnchorRect(anchorRef, setAnchorRect)
  }, [anchorRef, setAnchorRect, tick, visible, windowHeight, windowWidth])
}
