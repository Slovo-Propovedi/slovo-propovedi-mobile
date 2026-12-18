import { usePathname } from 'expo-router'
import { useEffect, useRef } from 'react'
import { clearSliderRegionEntry } from './sliderRegionEntry'

/**
 * Clears route-scoped content-region entry memory on a route change, so a
 * stale entry from another screen can never be targeted.
 */
export const useRegionEntryRouteReset = (): void => {
  const pathname = usePathname()
  const previousRef = useRef(pathname)
  useEffect(() => {
    if (previousRef.current === pathname) return
    previousRef.current = pathname
    clearSliderRegionEntry()
  }, [pathname])
}
