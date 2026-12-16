import { useAction } from '@reatom/npm-react'
import { useEffect, useState } from 'react'
import { markSplashThemeHydrated } from '../../splash-screen/splashState'
import { loadDynamicColors, loadThemeMode } from '../model'

/**
 * Loads the persisted theme preferences after mount and reports their hydration
 * to the splash gate. The report fires after the render that commits the loaded
 * theme, so the splash can never reveal the pre-hydration default.
 * @returns Whether the persisted theme preferences have settled.
 */
export const useThemeHydration = (): boolean => {
  const loadThemeModeAction = useAction(loadThemeMode)
  const loadDynamicColorsAction = useAction(loadDynamicColors)
  const [isThemeLoaded, setIsThemeLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false

    void Promise.allSettled([loadThemeModeAction(), loadDynamicColorsAction()]).then(() => {
      if (cancelled) return

      setIsThemeLoaded(true)
    })

    return () => {
      cancelled = true
    }
  }, [loadThemeModeAction, loadDynamicColorsAction])

  useEffect(() => {
    if (!isThemeLoaded) return

    markSplashThemeHydrated()
  }, [isThemeLoaded])

  return isThemeLoaded
}
