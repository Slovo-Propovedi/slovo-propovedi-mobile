import { type RefObject, useCallback } from 'react'
import { type ViewInstance } from 'react-native'
import { useMenuArrowFocus } from '../../lib/arrow-group'

/**
 * Keyboard and ref wiring of one menu surface: arrow-key navigation (with the
 * blocked-edge pulse handed to the kernel) composed with the surface ref that
 * feeds the web wheel listener. Both hooks stay unchanged off web, so the ref
 * composition is the only extra work on native.
 * @param params - Grid size, pulse primitive, surface node ref and visibility.
 * @param params.gridItemCount - Leading items rendered as the primary grid row.
 * @param params.pulseMenuJelly - Kernel jelly pulse called on a blocked edge.
 * @param params.surfaceNodeRef - Ref receiving the menu surface node.
 * @param params.visible - Whether the menu is open.
 * @returns Arrow-focus props to spread on the menu container.
 */
export const useMenuSurfaceInputs = ({
  gridItemCount,
  pulseMenuJelly,
  surfaceNodeRef,
  visible,
}: {
  gridItemCount?: number
  pulseMenuJelly: (direction: 'down' | 'up', strength?: number) => void
  surfaceNodeRef: RefObject<null | ViewInstance>
  visible: boolean
}) => {
  const { menuProps } = useMenuArrowFocus({
    gridCount: gridItemCount ?? 0,
    onBlockedArrow: pulseMenuJelly,
    visible,
  })
  const { ref: attachArrowFocusRef } = menuProps
  const ref = useCallback(
    (node: null | ViewInstance) => {
      surfaceNodeRef.current = node
      attachArrowFocusRef(node)
    },
    [attachArrowFocusRef, surfaceNodeRef],
  )

  return { menuProps: { onKeyDown: menuProps.onKeyDown, ref } }
}
