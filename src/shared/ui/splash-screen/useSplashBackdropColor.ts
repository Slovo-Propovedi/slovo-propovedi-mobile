import { useColorScheme } from 'react-native'
import { getSplashBackgroundColor } from './splashScreen'
import { useSplashReleased } from './useSplashReleased'

/**
 * Backdrop color behind everything: the native splash color while the splash
 * is held, the active theme background once it is released.
 * @param themeBackground - Active theme background color.
 * @returns Opaque backdrop color.
 */
export const useSplashBackdropColor = (themeBackground: string): string => {
  const isSplashReleased = useSplashReleased()
  const colorScheme = useColorScheme()

  return isSplashReleased ? themeBackground : getSplashBackgroundColor(colorScheme)
}
