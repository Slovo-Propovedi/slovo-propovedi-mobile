import { useEffect, useState } from 'react'
import { isTVPlatform } from '../../../lib/tv/isTVPlatform'

// Cold start only: the first slider title mounted in the launch may claim the
// initial native TV focus. A later slider (route remount, secondary slider)
// must not steal the launch's focus.
let isLaunchClaimed = false

/** Test seam: the launch flag outlives a single test's component tree. */
export const resetInitialTvSliderFocus = (): void => {
  isLaunchClaimed = false
}

/**
 * Arms the one-shot native-focus request for the first slider header on an
 * Android TV cold start. Only a TV build ever claims; phones and tablets must
 * never auto-focus the slider header. The claim is spent by the first focus or
 * blur arrival on that title and never re-armed.
 */
export const useInitialTvSliderFocus = () => {
  const [claimsInitialFocus, setClaimsInitialFocus] = useState(false)

  useEffect(() => {
    if (!isTVPlatform() || isLaunchClaimed) return

    isLaunchClaimed = true
    // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks-extra/no-direct-set-state-in-use-effect -- arm the one-shot native focus claim after mount so the view exists
    setClaimsInitialFocus(true)
  }, [])

  const releaseInitialFocus = () => setClaimsInitialFocus(false)

  return { claimsInitialFocus, releaseInitialFocus }
}
