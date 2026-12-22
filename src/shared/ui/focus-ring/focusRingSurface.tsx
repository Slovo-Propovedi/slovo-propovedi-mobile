import { createContext, type ReactNode, useContext } from 'react'

const FocusRingSurfaceContext = createContext<string | undefined>(undefined)

/**
 * Background color behind the focus rings of a subtree. When the surface is
 * the branded orange, `FocusRing` switches to white so the ring stays visible;
 * regular/dark surfaces keep the accent color. Dialogs/menus reset the context
 * to their own theme surface.
 * @param props - Surface props.
 * @param props.backgroundColor - Resolved surface background, undefined for theme.
 * @param props.children - Subtree controls.
 */
export const FocusRingSurfaceProvider = ({
  backgroundColor,
  children,
}: {
  backgroundColor?: string
  children: ReactNode
}) => (
  <FocusRingSurfaceContext.Provider value={backgroundColor}>
    {children}
  </FocusRingSurfaceContext.Provider>
)

/**
 * Resolved background color behind the current focus-ring surface.
 * @returns Surface color or undefined on theme backgrounds.
 */
export const useFocusRingSurface = (): string | undefined => useContext(FocusRingSurfaceContext)
