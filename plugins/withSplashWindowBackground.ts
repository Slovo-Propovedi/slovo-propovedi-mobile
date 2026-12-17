import { AndroidConfig, type ConfigPlugin, withAndroidStyles } from '@expo/config-plugins'

const APP_THEME = 'AppTheme'
const WINDOW_BACKGROUND_ITEM = 'android:windowBackground'
const SPLASH_BACKGROUND_COLOR = '@color/splashscreen_background'
const MISSING_APP_THEME_ERROR = `withSplashWindowBackground: style "${APP_THEME}" not found in styles.xml`

// AppTheme has no android:windowBackground, so between the system splash removal
// (postSplashScreenTheme) and React's first surface frame the window decor falls back
// to the day-mode theme background (white) — a visible flash on a dark TV. Pointing the
// window background at @color/splashscreen_background makes that gap frame carry the
// splash color in both modes: expo-splash-screen emits the color in values/colors.xml
// (#f16031) and values-night/colors.xml (#000000), and Android resolves the qualifier.
// Idempotent: assignStylesValue overwrites the same item on re-run.
export const withSplashWindowBackground: ConfigPlugin = config =>
  withAndroidStyles(config, stylesConfig => {
    const parent = AndroidConfig.Styles.getAppThemeGroup()

    // Fail fast: silently creating AppTheme here would fall back to the wrong parent theme.
    if (!AndroidConfig.Styles.getStyleParent(stylesConfig.modResults, parent))
      throw new Error(MISSING_APP_THEME_ERROR)

    stylesConfig.modResults = AndroidConfig.Styles.assignStylesValue(stylesConfig.modResults, {
      add: true,
      name: WINDOW_BACKGROUND_ITEM,
      parent,
      value: SPLASH_BACKGROUND_COLOR,
    })

    return stylesConfig
  })
