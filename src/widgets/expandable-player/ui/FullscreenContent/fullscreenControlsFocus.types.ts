import { type ViewInstance } from 'react-native'
import { type DpadFocusTarget } from 'shared/lib/tv'

export interface FullscreenControlsFocus {
  addToPlaylist?: DpadFocusTarget
  duration?: DpadFocusTarget
  favorite?: DpadFocusTarget
  getNode: (slot: FullscreenControlSlot) => null | ViewInstance
  menu?: DpadFocusTarget
  next?: DpadFocusTarget
  play?: DpadFocusTarget
  playlist?: DpadFocusTarget
  prev?: DpadFocusTarget
  progressBar?: DpadFocusTarget
  repeat?: DpadFocusTarget
}

export type FullscreenControlSlot =
  | 'addToPlaylist'
  | 'duration'
  | 'favorite'
  | 'menu'
  | 'next'
  | 'play'
  | 'playlist'
  | 'prev'
  | 'progressBar'
  | 'repeat'
