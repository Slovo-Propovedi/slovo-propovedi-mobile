import { useAction, useAtom, useCtx } from '@reatom/npm-react'
import * as NavigationBar from 'expo-navigation-bar'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useMemo } from 'react'
import { Appearance, Platform, useColorScheme } from 'react-native'
import { reportError } from '../../../model/error-dialog'
import { updateCOLORS } from '../colors'
import {
  currentThemeAtom,
  dynamicColorsEnabledAtom,
  setSystemTheme,
  themeModeAtom,
  updateThemeBasedOnMode,
} from '../model'
import { syncThemeColorMeta } from './syncThemeColorMeta'
import { ThemeContext } from './themeContext'
import { useThemeHydration } from './useThemeHydration'

const SPLASH_FADE_MS = 300

// The web splash shell (public/index.html, #sp-splash) sits next to #root and
// covers the app until React mounts. `html.has-splash` keeps #root invisible, so
// the fading (opaque) splash only ever reveals the themed background — never the
// mounted app with its layout/scrollbars. Fade the splash, then drop it and
// reveal #root in the same tick: the app appears without shifting the splash,
// which is already transparent by then.
const dismissWebSplash = () => {
  // Escape-key/modal tests install a partial `document` stub; only touch the DOM
  // when the real query API is present.
  if (typeof document.getElementById !== 'function') return

  const splash = document.getElementById('sp-splash')
  if (!splash) return

  splash.style.opacity = '0'
  setTimeout(() => {
    splash.remove()
    document.documentElement.classList.remove('has-splash')
  }, SPLASH_FADE_MS)
}

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [currentTheme] = useAtom(currentThemeAtom)
  const [themeMode] = useAtom(themeModeAtom)
  const [dynamicEnabled] = useAtom(dynamicColorsEnabledAtom)
  const systemTheme = useColorScheme()
  const ctx = useCtx()
  const setSystemThemeAction = useAction(setSystemTheme)
  const updateThemeBasedOnModeAction = useAction(updateThemeBasedOnMode)
  const isThemeLoaded = useThemeHydration()

  const isLight = dynamicEnabled
    ? systemTheme === 'light'
    : themeMode === 'system'
      ? systemTheme === 'light'
      : themeMode === 'light'

  useEffect(() => {
    updateCOLORS(ctx)
  }, [currentTheme, ctx])

  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      if (colorScheme) setSystemThemeAction(colorScheme as 'dark' | 'light')
    })
    return () => subscription.remove()
  }, [setSystemThemeAction])

  useEffect(() => {
    void updateThemeBasedOnModeAction()
  }, [themeMode, dynamicEnabled, systemTheme, updateThemeBasedOnModeAction])

  useEffect(() => {
    if (Platform.OS !== 'android') return
    try {
      // Sync wrapper over a native AsyncFunction: a native rejection escapes this try-catch as an
      // unhandled rejection (acceptable — cosmetic call, no dialog/crash path on native)
      NavigationBar.setStyle(isLight ? 'dark' : 'light')
    } catch (error) {
      reportError(error, 'Не удалось настроить системную навигационную панель')
    }
  }, [isLight])

  useEffect(() => {
    // Feed the active theme into the CSS shell vars declared in public/index.html.
    if (Platform.OS !== 'web' || typeof document === 'undefined') return
    const root = document.documentElement.style
    root.setProperty('--sp-scrollbar-thumb', String(currentTheme.textMuted))
    root.setProperty('--sp-scrollbar-thumb-hover', String(currentTheme.text))
    // Recolor the browser's default focus outline to the theme accent, so UA
    // rings match a dynamic (Material You) primary instead of the static fallback.
    root.setProperty('--sp-focus-color', String(currentTheme.primary))
    // Paint the overscroll/reset area (html/body) with the active theme so a dark
    // theme never flashes the static light fallback from public/index.html.
    const background = String(currentTheme.background)
    root.backgroundColor = background
    if (document.body) document.body.style.backgroundColor = background
    // Keep the browser chrome (status/nav bars, PWA title bar) on the active
    // theme instead of the static accent from public/index.html.
    syncThemeColorMeta(background)
    // The web splash stays until the persisted theme is applied: dismissing it
    // on the pre-hydration theme would flash the wrong background.
    if (isThemeLoaded) dismissWebSplash()
  }, [currentTheme, isThemeLoaded])

  // Memoized: the hydration state flip re-renders this provider, and a fresh
  // context object would re-render every `useTheme` consumer for nothing.
  const themeValue = useMemo(
    () => ({ currentTheme, isLight, themeMode }),
    [currentTheme, isLight, themeMode],
  )

  return (
    <ThemeContext.Provider value={themeValue}>
      <StatusBar style='auto' />
      {children}
    </ThemeContext.Provider>
  )
}
