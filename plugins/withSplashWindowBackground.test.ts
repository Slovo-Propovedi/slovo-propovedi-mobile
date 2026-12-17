import { type AndroidConfig, type ExportedConfig } from '@expo/config-plugins'
import { withSplashWindowBackground } from './withSplashWindowBackground'

const APP_THEME = 'AppTheme'
const SPLASH_STYLE = 'Theme.App.SplashScreen'
const WINDOW_BACKGROUND_ITEM = 'android:windowBackground'
const SPLASH_BACKGROUND_REF = '@color/splashscreen_background'

const createStyles = (): AndroidConfig.Resources.ResourceXML => ({
  resources: {
    style: [
      {
        $: { name: APP_THEME, parent: 'Theme.AppCompat.DayNight.NoActionBar' },
        item: [
          { _: '@color/colorPrimary', $: { name: 'colorPrimary' } },
          { _: '@android:color/transparent', $: { name: 'android:statusBarColor' } },
        ],
      },
      {
        $: { name: SPLASH_STYLE, parent: 'Theme.SplashScreen' },
        item: [
          { _: '@color/splashscreen_background', $: { name: 'windowSplashScreenBackground' } },
          { _: '@style/AppTheme', $: { name: 'postSplashScreenTheme' } },
        ],
      },
    ],
  },
})

const applySplashWindowBackground = async (
  styles: AndroidConfig.Resources.ResourceXML,
): Promise<AndroidConfig.Resources.ResourceXML> => {
  const baseConfig = { name: 'test', slug: 'test' }
  // ConfigPlugin is typed ExpoConfig → ExpoConfig; the mods it registers live on ExportedConfig.
  const configWithMods = withSplashWindowBackground(baseConfig) as ExportedConfig
  const stylesMod = configWithMods.mods?.android?.styles

  if (!stylesMod) throw new Error('withSplashWindowBackground did not register a styles mod')

  const result = await stylesMod({
    ...baseConfig,
    modRawConfig: baseConfig,
    modRequest: {
      introspect: false,
      modName: 'styles',
      platform: 'android',
      platformProjectRoot: '/tmp/android',
      projectRoot: '/tmp',
    },
    modResults: styles,
  })

  return result.modResults
}

const styleByName = (styles: AndroidConfig.Resources.ResourceXML, name: string) =>
  styles.resources.style?.find(style => style.$.name === name)

const itemsOf = (styles: AndroidConfig.Resources.ResourceXML, name: string) =>
  styleByName(styles, name)?.item ?? []

describe('withSplashWindowBackground', () => {
  test('sets the AppTheme windowBackground to the splash color resource', async () => {
    const result = await applySplashWindowBackground(createStyles())
    const windowBackground = itemsOf(result, APP_THEME).filter(
      item => item.$.name === WINDOW_BACKGROUND_ITEM,
    )

    expect(windowBackground).toHaveLength(1)
    expect(windowBackground[0]._).toBe(SPLASH_BACKGROUND_REF)
  })

  test('preserves other AppTheme items and the splash style', async () => {
    const result = await applySplashWindowBackground(createStyles())
    const appThemeItems = itemsOf(result, APP_THEME).map(item => item.$.name)

    expect(appThemeItems).toEqual([
      'colorPrimary',
      'android:statusBarColor',
      WINDOW_BACKGROUND_ITEM,
    ])
    expect(itemsOf(result, SPLASH_STYLE)).toEqual(itemsOf(createStyles(), SPLASH_STYLE))
  })

  test('is idempotent when prebuild runs again on its own output', async () => {
    const once = await applySplashWindowBackground(createStyles())
    const twice = await applySplashWindowBackground(once)

    expect(twice).toEqual(once)
  })

  test('replaces an existing windowBackground instead of duplicating it', async () => {
    const styles = createStyles()
    const appTheme = styleByName(styles, APP_THEME)

    appTheme?.item.push({ _: '@android:color/white', $: { name: WINDOW_BACKGROUND_ITEM } })

    const result = await applySplashWindowBackground(styles)
    const windowBackground = itemsOf(result, APP_THEME).filter(
      item => item.$.name === WINDOW_BACKGROUND_ITEM,
    )

    expect(windowBackground).toEqual([
      { _: SPLASH_BACKGROUND_REF, $: { name: WINDOW_BACKGROUND_ITEM } },
    ])
  })

  test('fails fast when AppTheme is missing', async () => {
    const styles: AndroidConfig.Resources.ResourceXML = { resources: { style: [] } }

    await expect(applySplashWindowBackground(styles)).rejects.toThrow(APP_THEME)
  })
})
