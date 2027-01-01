import { useCallback, useEffect, useRef } from 'react'
import { type SharedValue } from 'react-native-reanimated'
import { runMenuClose } from './runMenuClose'
import { runMenuEntrance } from './runMenuEntrance'
import { type MenuDragValues } from './useMenuDragValues'

/**
 * Entrance/exit lifecycle of one menu surface: starts the button->bubble shape
 * morph once the menu is measured (re-armed after a close) and collapses it
 * back on close. TV skips the entrance and closes synchronously.
 * @param params - Shared values and geometry driving entrance and close.
 * @param params.cornerS - Corner morph circle-ness (1 = circle, 0 = rest).
 * @param params.dimOpacity - Backdrop dim opacity.
 * @param params.drag - Drag shared values, reset on close completion.
 * @param params.isTV - True on TV, where animations are skipped.
 * @param params.menuHeight - Measured menu height in px.
 * @param params.menuWidth - Measured menu width in px.
 * @param params.opacity - Menu container opacity.
 * @param params.progress - Shape morph progress (0 = button circle, 1 = menu).
 * @param params.visible - Whether the menu is mounted/visible.
 * @returns Close starter that collapses the surface.
 */
export const useMenuEntrance = ({
  cornerS,
  dimOpacity,
  drag,
  isTV,
  menuHeight,
  menuWidth,
  opacity,
  progress,
  visible,
}: {
  cornerS: SharedValue<number>
  dimOpacity: SharedValue<number>
  drag: MenuDragValues
  isTV: boolean
  menuHeight: number
  menuWidth: number
  opacity: SharedValue<number>
  progress: SharedValue<number>
  visible: boolean
}) => {
  const hasOpened = useRef(false)

  useEffect(() => {
    if (isTV || !visible || menuHeight <= 0 || menuWidth <= 0 || hasOpened.current) return
    hasOpened.current = true
    runMenuEntrance({ cornerS, dimOpacity, opacity, progress })
  }, [cornerS, dimOpacity, isTV, menuHeight, menuWidth, opacity, progress, visible])

  const startClose = useCallback(
    (done: () => void) => {
      if (isTV) {
        done()
        return
      }
      // Re-arms the entrance for a later reopen.
      hasOpened.current = false
      runMenuClose({ cornerS, dimOpacity, drag, opacity, progress }, done)
    },
    [cornerS, dimOpacity, drag, isTV, opacity, progress],
  )

  return { startClose }
}
