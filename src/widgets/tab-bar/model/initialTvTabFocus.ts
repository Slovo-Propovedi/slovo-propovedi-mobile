import { action, atom } from '@reatom/framework'
import { isTVPlatform } from 'shared/lib/tv'

// Cold start only: the first tab-bar mount of the launch may claim the native
// TV focus. A later mount (tab layout remount, Fast Refresh) must not steal it.
let isLaunchClaimed = false

/** Test seam: the launch flag outlives a single test's component tree. */
export const resetInitialTvTabFocus = (): void => {
  isLaunchClaimed = false
}

export const initialTvTabFocusPendingAtom = atom(false, 'initialTvTabFocusPendingAtom')

/**
 * Arms the one-shot native-focus request for the bar's active tab on an
 * Android TV cold start. The tab bar mounts after the screen content, so
 * without a preferred focus the engine lands on the page; the active tab
 * claims it instead. Only the first mount of the launch claims.
 */
export const claimInitialTvTabFocus = action(ctx => {
  // A remount re-reads the atom from the same ctx: an unspent claim must not
  // survive it, or the freshly mounted tab would request focus again.
  if (isLaunchClaimed) {
    initialTvTabFocusPendingAtom(ctx, false)
    return
  }

  isLaunchClaimed = true
  initialTvTabFocusPendingAtom(ctx, isTVPlatform())
}, 'claimInitialTvTabFocus')

/**
 * Spends the claim on the first tab focus event or a route change, so later
 * navigations and their focus restorations never pull focus to the bar.
 */
export const spendInitialTvTabFocus = action(ctx => {
  initialTvTabFocusPendingAtom(ctx, false)
}, 'spendInitialTvTabFocus')
