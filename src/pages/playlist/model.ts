import { action, atom } from '@reatom/framework'

export const isCachingPlaylistAtom = atom(false, 'isCachingPlaylistAtom')

// Local to the playlist screen: the in-page pill must never touch the global
// search session atoms. React Navigation can keep a previous playlist screen
// mounted (frozen), so the query is cleared both on mount and on unmount (see
// `usePlaylistSearchFilter`).
export const playlistSearchQueryAtom = atom('', 'playlistSearchQueryAtom')

// Mirrors which caret/focus state the pill's field reports. Page-level rather
// than component-local because the scroll worklet must also drop the focus
// (scroll-down dismisses the keyboard); the pill resets it on mount/unmount so
// a frozen screen never leaks the keyboard claim.
export const playlistSearchFieldFocusedAtom = atom(false, 'playlistSearchFieldFocusedAtom')

export const setPlaylistSearchFieldFocused = action((ctx, isFocused: boolean) => {
  if (ctx.get(playlistSearchFieldFocusedAtom) === isFocused) return

  playlistSearchFieldFocusedAtom(ctx, isFocused)
}, 'setPlaylistSearchFieldFocused')

// Closing the pill abandons the search: Escape, hardware Back and every other
// imperative close clears the query together with the collapse, so reopening
// never resurrects the previous filter.
export const resetPlaylistSearchQuery = action(ctx => {
  if (ctx.get(playlistSearchQueryAtom) === '') return

  playlistSearchQueryAtom(ctx, '')
}, 'resetPlaylistSearchQuery')
