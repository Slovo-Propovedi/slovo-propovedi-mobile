import { createContext, useContext } from 'react'
import { type ListFocusGate } from 'shared/lib/list-navigation'

// The track list owns the roving model and element refs; each row asks for its
// gate by data index. `undefined` outside the gated list (native, standalone).
export const PlaylistRowFocusContext = createContext<
  ((rowIndex: number) => ListFocusGate | undefined) | undefined
>(undefined)

export const usePlaylistRowFocus = (rowIndex: number) =>
  useContext(PlaylistRowFocusContext)?.(rowIndex)
