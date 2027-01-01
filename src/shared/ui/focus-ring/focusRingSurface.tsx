import { type ReactNode } from 'react'
import { FocusRingInsetContext, FocusRingSurfaceContext } from './focusRingSurfaceContext'

/**
 * Background color behind the focus rings of a subtree. When the surface is
 * the branded orange, `FocusRing` switches to white so the ring stays visible;
 * regular/dark surfaces keep the accent color. Dialogs/menus reset the context
 * to their own theme surface. `ringInset` insets the rings of the subtree from
 * their host bounds for surfaces whose clip would cut a flush ring (menus).
 * @param props - Surface props.
 * @param props.backgroundColor - Resolved surface background, undefined for theme.
 * @param props.children - Subtree controls.
 * @param props.ringInset - Ring inset in px from host bounds (default 0).
 */
export const FocusRingSurfaceProvider = ({
  backgroundColor,
  children,
  ringInset = 0,
}: {
  backgroundColor?: string
  children: ReactNode
  ringInset?: number
}) => (
  <FocusRingSurfaceContext.Provider value={backgroundColor}>
    <FocusRingInsetContext.Provider value={ringInset}>{children}</FocusRingInsetContext.Provider>
  </FocusRingSurfaceContext.Provider>
)
