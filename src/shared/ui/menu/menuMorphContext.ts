import { createContext, useContext } from 'react'

// True once the enclosing menu surface finished its entrance morph (shape
// fully deployed); the inner ScrollView keeps its scrollbar hidden while the
// surface is still a growing circle. Defaults to settled outside a portal.
export const MenuMorphContext = createContext(true)

/**
 * Shape-morph state of the enclosing menu surface, consumed by
 * MenuDropdownContent to gate the inner scrollbar on the fully deployed state.
 * @returns True once the surface shape morph has settled.
 */
export const useMenuMorphSettled = (): boolean => useContext(MenuMorphContext)
