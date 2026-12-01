import { action, atom } from '@reatom/framework'
import { Platform } from 'react-native'
import { isBarCollapsedAtom } from 'shared/ui/layout'
import { isSearchOpenAtom, MIN_QUERY_LENGTH, searchQueryAtom } from './model'

// Query counts as active only once it reaches MIN_QUERY_LENGTH after trimming;
// whitespace-only input keeps the sections mode and never pins the field.
export const isSearchQueryActive = (query: string) => query.trim().length >= MIN_QUERY_LENGTH

// The bottom field pill lives in the bottom chrome only while the search route
// is open, and only while the bar is expanded or the query is active. The route
// no longer writes its session flag: the input moved to the page, so in the app
// this is always false. The bottom-island morph suite still exercises the pill
// through it until that dead mode is removed.
export const isSearchFieldVisibleAtom = atom(ctx => {
  if (!ctx.spy(isSearchOpenAtom)) return false

  const isBarCollapsed = ctx.spy(isBarCollapsedAtom)

  return !isBarCollapsed || isSearchQueryActive(ctx.spy(searchQueryAtom))
}, 'isSearchFieldVisibleAtom')

// The bar is a full-width search surface only while the keyboard owns the
// field; the morph reads this flag to retract the tab island.
export const isSearchFieldFocusedAtom = atom(false, 'isSearchFieldFocusedAtom')

// External writer for the focus flag: the page field reports focus on mobile
// web, where the search route reads it as the keyboard-lift suppression gate —
// the island and mini player stay parked UNDER the keyboard (nothing lifts or
// hides). With the field blurred the web lift keeps compensating the Safari
// toolbar band. Native never writes it; its suppression is route-mounted.
export const setSearchFieldFocused = action((ctx, focused: boolean) => {
  isSearchFieldFocusedAtom(ctx, focused)
}, 'setSearchFieldFocused')

// Visual retraction of the compact bottom chrome (the retired bottom-pill
// mode). Web must NOT retract: there the same focus flag only gates the lift
// suppression, so the island and mini player remain visible under the keyboard.
export const isSearchChromeRetractAtom = atom(ctx => {
  if (Platform.OS === 'web') return false

  return ctx.spy(isSearchFieldFocusedAtom)
}, 'isSearchChromeRetractAtom')

// External request to focus the visible search input: a tap anywhere on the
// open pill's surface bumps the nonce, and `SearchBar` focuses the field once
// per request. Focus stays user-driven — only a real gesture raises this.
export const searchFocusRequestAtom = atom(0, 'searchFocusRequestAtom')

export const focusSearchInput = action(ctx => {
  searchFocusRequestAtom(ctx, ctx.get(searchFocusRequestAtom) + 1)
}, 'focusSearchInput')
