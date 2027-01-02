import { useCallback, useEffect, useRef, useState } from 'react'
import { type SharedValue, useAnimatedReaction } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { runMenuClose } from './runMenuClose'
import { runMenuEntrance } from './runMenuEntrance'
import { type MenuDragValues } from './useMenuDragValues'

/**
 * Entrance/exit lifecycle of one menu surface: starts the button->bubble shape
 * morph once the menu is measured (re-armed after a close) and collapses it
 * back on close. TV skips the entrance and closes synchronously.
 * `isShapeSettled` mirrors the corner driver for JS consumers: true only once
 * the two-phase entrance has landed (size morph + radius settle), false while
 * the morph runs and when close re-arms the circle.
 * @param params - Shared values and geometry driving entrance and close.
 * @param params.cornerS - Radius driver (1 = circle, 0 = rest).
 * @param params.drag - Drag shared values, reset on close completion.
 * @param params.isTV - True on TV, where animations are skipped.
 * @param params.menuHeight - Measured menu height in px.
 * @param params.menuWidth - Measured menu width in px.
 * @param params.opacity - Menu container opacity.
 * @param params.progress - Shape morph progress (0 = button circle, 1 = menu).
 * @param params.visible - Whether the menu is mounted/visible.
 * @returns Close starter that collapses the surface and the settled flag.
 */
export const useMenuEntrance = ({
  cornerS,
  drag,
  isTV,
  menuHeight,
  menuWidth,
  opacity,
  progress,
  visible,
}: {
  cornerS: SharedValue<number>
  drag: MenuDragValues
  isTV: boolean
  menuHeight: number
  menuWidth: number
  opacity: SharedValue<number>
  progress: SharedValue<number>
  visible: boolean
}) => {
  const hasOpened = useRef(false)
  // TV rests at cornerS 0 (no entrance); other platforms start at the circle (1).
  const [isShapeSettled, setIsShapeSettled] = useState(isTV)

  // The radius driver is the single "fully deployed" signal: it is held at the
  // circle through the size morph, lands at 0 when the entrance settles, and is
  // driven back to 1 by close.
  useAnimatedReaction(
    () => cornerS.value === 0,
    (settled, previous) => {
      if (settled === previous) return
      scheduleOnRN(setIsShapeSettled, settled)
    },
  )

  useEffect(() => {
    if (isTV || !visible || menuHeight <= 0 || menuWidth <= 0 || hasOpened.current) return
    hasOpened.current = true
    runMenuEntrance({ cornerS, opacity, progress })
  }, [cornerS, isTV, menuHeight, menuWidth, opacity, progress, visible])

  const startClose = useCallback(
    (done: () => void) => {
      if (isTV) {
        done()
        return
      }
      // Re-arms the entrance for a later reopen.
      hasOpened.current = false
      runMenuClose({ cornerS, drag, opacity, progress }, done)
    },
    [cornerS, drag, isTV, opacity, progress],
  )

  return { isShapeSettled, startClose }
}
