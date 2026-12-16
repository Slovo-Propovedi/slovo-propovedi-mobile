import { type ComponentType } from 'react'
import { type ColorValue } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { type DpadFocusTarget } from 'shared/lib/tv'

/**
 * Playlist header menu injected by the app layer (the widget never imports
 * pages). `iconColor` lets the player tint the trigger for its dark backdrop
 * while the playlist page keeps its own theme tint. `dpadFocus` joins the
 * trigger to the sheet's D-pad chain (Down to the list container, Up to the
 * info-block action row).
 */
export type PlaylistMenuSlot = ComponentType<{
  dpadFocus?: DpadFocusTarget
  iconColor?: ColorValue
  playlist: PlaylistData
}>
