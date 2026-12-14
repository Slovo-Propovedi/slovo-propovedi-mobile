import { createContext, useContext } from 'react'

// Native react tag of the nearest gated list focus container. Header controls
// inside the list subtree read it to set an explicit Down route into the list
// entry target — the unentered container itself.
const ListFocusTargetContext = createContext<number | undefined>(undefined)

export const ListFocusTargetProvider = ListFocusTargetContext.Provider

export const useListFocusTargetId = (): number | undefined => useContext(ListFocusTargetContext)
