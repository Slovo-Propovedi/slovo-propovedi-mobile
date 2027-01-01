import { createContext, useContext } from 'react'
import { type MenuScrollState } from './useMenuScrollState'

export const MenuScrollContext = createContext<MenuScrollState | null>(null)

/**
 * Inner-scroll wiring of the enclosing menu, consumed by MenuDropdownContent
 * to attach its ScrollView to the kernel scroll state.
 * @returns The enclosing menu scroll state, or null outside a menu portal.
 */
export const useMenuScroll = (): MenuScrollState | null => useContext(MenuScrollContext)
