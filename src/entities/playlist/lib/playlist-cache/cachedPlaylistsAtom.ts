import { atom } from '@reatom/framework'
import { type CachedPlaylists } from './cachedPlaylistsSchema'

// Warm in-memory copy of the persisted per-id snapshots: a second open in the
// same session reads it without touching AsyncStorage.
export const cachedPlaylistsAtom = atom<CachedPlaylists>({}, 'cachedPlaylistsAtom')
