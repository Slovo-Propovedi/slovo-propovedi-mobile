import { createContext, useContext } from 'react'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { type SermonShape } from 'shared/model'

export interface PlaylistEditRowContextValue {
  dragModeId: null | string
  getRowFocusFor: (sermonId: string) => ListFocusGate | undefined
  onHandlePress: (sermonId: string) => void
  onRequestDelete: (sermon: SermonShape) => void
}

export const PlaylistEditRowContext = createContext<null | PlaylistEditRowContextValue>(null)

/**
 * Access the playlist-edit row context; fails fast outside the drag list.
 * @returns The active context value.
 */
export const usePlaylistEditRowContext = (): PlaylistEditRowContextValue => {
  const context = useContext(PlaylistEditRowContext)
  if (context === null)
    throw new Error('PlaylistEditRow must be rendered inside PlaylistEditDragList')

  return context
}
