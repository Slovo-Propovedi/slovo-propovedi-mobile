import { useAction, useCtx } from '@reatom/npm-react'
import { useEffect, useRef } from 'react'
import { Keyboard } from 'react-native'
import { isSearchRoutePath, resetSearchSession } from 'features/sermon-search/@x/barMorph'
import { searchSessionNonceAtom, submittedSearchQueryAtom } from '../model/searchSession'

/**
 * Syncs the search session with the `/search` route ownership of the screen.
 *
 * Opening the route does NOT focus the page field: the user taps it manually, so
 * entering the search tab never raises the keyboard on its own (the
 * external-focus channel stays for other paths). While the router path stays
 * `/search` (or a nested `/search/*` detail) the session survives a detail push.
 *
 * When the path leaves the search route, the whole session is reset in one
 * transaction (query, focus, input channel, page/scope state via the session
 * nonce) and the keyboard is dismissed. The reset is driven by the route, never
 * by a blur effect: a blur fires on pushes inside the search route too, and
 * those must keep the session intact.
 * @param pathname - Current `usePathname()` value (query strings stripped).
 */
export const useClearSearchOnLeave = (pathname: string) => {
  const ctx = useCtx()
  const resetSession = useAction(resetSearchSession)
  const wasSearchRef = useRef(false)

  useEffect(() => {
    const isSearch = isSearchRoutePath(pathname)
    const wasSearch = wasSearchRef.current
    wasSearchRef.current = isSearch

    if (!wasSearch || isSearch) return

    void resetSession()
    submittedSearchQueryAtom(ctx, null)
    searchSessionNonceAtom(ctx, ctx.get(searchSessionNonceAtom) + 1)
    Keyboard.dismiss()
  }, [pathname, ctx, resetSession])
}
