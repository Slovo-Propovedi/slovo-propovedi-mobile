import { atom } from '@reatom/framework'

export const isCachingPlaylistAtom = atom(false, 'isCachingPlaylistAtom')

// Local to the playlist screen: the in-page pill must never touch the global
// search session atoms. The screen unmounts with the pill, so the query is
// cleared on unmount (see `usePlaylistSearchFilter`).
export const playlistSearchQueryAtom = atom('', 'playlistSearchQueryAtom')
