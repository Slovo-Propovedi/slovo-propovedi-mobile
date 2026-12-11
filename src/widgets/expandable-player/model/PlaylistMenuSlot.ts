import { type ComponentType } from 'react'
import { type PlaylistData } from 'entities/playlist'

/** Playlist header menu injected by the app layer (the widget never imports pages). */
export type PlaylistMenuSlot = ComponentType<{ playlist: PlaylistData }>
