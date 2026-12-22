import { createContext, useContext } from 'react'

// Background color behind the focus rings of a subtree. `undefined` means the
// rings follow the active theme surface.
export const FocusRingSurfaceContext = createContext<string | undefined>(undefined)

/**
 * Resolved background color behind the current focus-ring surface.
 * @returns Surface color or undefined on theme backgrounds.
 */
export const useFocusRingSurface = (): string | undefined => useContext(FocusRingSurfaceContext)
