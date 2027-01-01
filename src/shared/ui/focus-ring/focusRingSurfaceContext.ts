import { createContext, useContext } from 'react'

// Background color behind the focus rings of a subtree. `undefined` means the
// rings follow the active theme surface.
export const FocusRingSurfaceContext = createContext<string | undefined>(undefined)
// Inset of the ring from its host bounds. Surfaces whose ancestor clips a
// rounded outline (menu surfaces with overflow: hidden) inset their rings so
// the clip never cuts them; 0 everywhere else.
export const FocusRingInsetContext = createContext(0)

/**
 * Resolved background color behind the current focus-ring surface.
 * @returns Surface color or undefined on theme backgrounds.
 */
export const useFocusRingSurface = (): string | undefined => useContext(FocusRingSurfaceContext)

/**
 * Ring inset of the current focus-ring surface.
 * @returns Inset in px from the host bounds (0 by default).
 */
export const useFocusRingInset = (): number => useContext(FocusRingInsetContext)
