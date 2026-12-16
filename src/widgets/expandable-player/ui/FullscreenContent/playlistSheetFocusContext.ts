import { createContext, useContext } from 'react'

interface PlaylistSheetFocus {
  /** Moves native focus back to the fullscreen playlist toggle. */
  requestToggleFocus: () => void
}

const PlaylistSheetFocusContext = createContext<null | PlaylistSheetFocus>(null)

export const PlaylistSheetFocusProvider = PlaylistSheetFocusContext.Provider

/**
 * Focus handoff of the fullscreen inline queue: its list restores focus to the
 * playlist toggle when Back exits the list focus.
 * @returns The focus handoff, or null outside the fullscreen player.
 */
export const usePlaylistSheetFocus = (): null | PlaylistSheetFocus =>
  useContext(PlaylistSheetFocusContext)
