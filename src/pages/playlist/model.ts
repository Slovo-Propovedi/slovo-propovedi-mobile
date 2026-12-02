import { atom } from '@reatom/framework'

export const isCachingPlaylistAtom = atom(false, 'isCachingPlaylistAtom')

// Local to the playlist screen: the in-page pill must never touch the global
// search session atoms. React Navigation can keep a previous playlist screen
// mounted (frozen), so the query is cleared both on mount and on unmount (see
// `usePlaylistSearchFilter`).
export const playlistSearchQueryAtom = atom('', 'playlistSearchQueryAtom')
