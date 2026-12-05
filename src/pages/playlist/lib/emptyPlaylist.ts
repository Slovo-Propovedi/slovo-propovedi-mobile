import { type PlaylistData } from 'entities/playlist'

// Safe fallback while the real playlist is loading or missing: the screen reads
// its fields before the status branch takes over.
export const EMPTY_PLAYLIST: PlaylistData = {
  artwork: null,
  cover: null,
  description: '',
  id: 'default',
  sermons: [],
  title: '',
}
