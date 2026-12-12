import { type ComponentType } from 'react'
import { type ColorValue } from 'react-native'
import { type PlaylistData } from 'entities/playlist'

/**
 * Playlist header menu injected by the app layer (the widget never imports
 * pages). `iconColor` lets the player tint the trigger for its dark backdrop
 * while the playlist page keeps its own theme tint.
 */
export type PlaylistMenuSlot = ComponentType<{ iconColor?: ColorValue; playlist: PlaylistData }>
