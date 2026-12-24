import { useAction, useAtom } from '@reatom/npm-react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import { MIN_QUERY_LENGTH, searchQueryAtom, typeSearchInput } from '../model'
import { isSearchFieldFocusedAtom } from '../model-searchField'

// Mirrors the search-page debounce, so the URL updates on the same cadence as
// the results. Uses `replace` (never `push`) — no history spam.
const URL_SYNC_DEBOUNCE_MS = 400

/**
 * Web-only: keeps `?search=<query>` on `/search` in sync with the search state.
 * A deep-linked `?search=` (>= MIN_QUERY_LENGTH) seeds the query through the
 * typing channel (`typeSearchInput`: canonical query + the external-input
 * request the field mirrors), so the visible field and the page state start
 * exactly as if the user had typed it; afterwards the query is mirrored back
 * into the URL with a debounced `router.setParams`, and stripped when the query
 * is cleared. Native is a no-op.
 *
 * The seed rule: always adopt at open; an external param change mid-session is
 * adopted only while the field is empty or unfocused, so a focused non-empty
 * field is never overwritten mid-typing. A ref guard marks every adopted value
 * so the debounced write-back never re-triggers the seed (no echo loop).
 *
 * `setParams` (not `replace`): `replace` mints a new route key, which remounts
 * SearchScreen and destroys the focused TextInput mid-typing. Updating the
 * current route's params keeps the screen (and the caret) alive; expo-router
 * still projects the new params into the browser URL.
 */
export const useSearchUrlSync = () => {
  const router = useRouter()
  const params = useLocalSearchParams<{ search?: string }>()
  const [query] = useAtom(searchQueryAtom)
  const [isFieldFocused] = useAtom(isSearchFieldFocusedAtom)
  const seedQuery = useAction(typeSearchInput)
  const lastSyncedRef = useRef<null | string>(null)
  const isFirstSyncRef = useRef(true)

  const incoming = typeof params.search === 'string' ? params.search.trim() : ''

  // Seed the query (and the visible field through the typing channel) from a
  // deep link; skip our own URL writes and leave a focused non-empty field alone.
  useEffect(() => {
    if (Platform.OS !== 'web') return
    if (incoming.length < MIN_QUERY_LENGTH) return
    if (incoming === lastSyncedRef.current) return

    lastSyncedRef.current = incoming
    if (isFieldFocused && query.trim() !== '') return
    seedQuery(incoming)
  }, [incoming, isFieldFocused, query, seedQuery])

  // Mirror the query back into the URL. The first run only adopts the incoming
  // param, so mounting `/search` without a query does not rewrite the URL.
  useEffect(() => {
    if (Platform.OS !== 'web') return

    if (isFirstSyncRef.current) {
      isFirstSyncRef.current = false
      lastSyncedRef.current = incoming
      return
    }

    const next = query.trim()
    if (next === lastSyncedRef.current) return

    const timer = setTimeout(() => {
      lastSyncedRef.current = next
      // Params update in place; `replace` would re-key the search route
      // and remount the screen, blurring the field the user is typing into.
      router.setParams({ search: next || undefined })
    }, URL_SYNC_DEBOUNCE_MS)

    return () => clearTimeout(timer)
  }, [incoming, query, router])
}
