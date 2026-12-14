import { type AndroidManifest, type ExportedConfig } from '@expo/config-plugins'
import { withAndroidManifestCleanup } from './withAndroidManifestCleanup'

const MAIN_ACTIVITY_NAME = '.MainActivity'
const CONFIG_CHANGES_ATTRIBUTE = 'android:configChanges'
const TEMPLATE_CONFIG_CHANGES =
  'keyboard|keyboardHidden|orientation|screenSize|screenLayout|uiMode|smallestScreenSize'

const createManifest = (configChanges: string): AndroidManifest => ({
  manifest: {
    $: { package: 'ru.test', 'xmlns:android': 'http://schemas.android.com/apk/res/android' },
    application: [
      {
        $: { 'android:name': '.MainApplication' },
        activity: [
          {
            $: {
              'android:name': MAIN_ACTIVITY_NAME,
              'android:screenOrientation': 'portrait',
              [CONFIG_CHANGES_ATTRIBUTE]: configChanges,
            },
          },
        ],
      },
    ],
    queries: [],
  },
})

const applyManifestCleanup = async (manifest: AndroidManifest): Promise<AndroidManifest> => {
  const baseConfig = { name: 'test', slug: 'test' }
  // ConfigPlugin is typed ExpoConfig → ExpoConfig; the mods it registers live on ExportedConfig.
  const configWithMods = withAndroidManifestCleanup(baseConfig) as ExportedConfig
  const manifestMod = configWithMods.mods?.android?.manifest

  if (!manifestMod) throw new Error('withAndroidManifestCleanup did not register a manifest mod')

  const result = await manifestMod({
    ...baseConfig,
    modRawConfig: baseConfig,
    modRequest: {
      introspect: false,
      modName: 'manifest',
      platform: 'android',
      platformProjectRoot: '/tmp/android',
      projectRoot: '/tmp',
    },
    modResults: manifest,
  })

  return result.modResults
}

const mainActivity = (manifest: AndroidManifest) => manifest.manifest.application?.[0].activity?.[0]

const configChangesOf = (manifest: AndroidManifest): string =>
  mainActivity(manifest)?.$[CONFIG_CHANGES_ATTRIBUTE] ?? ''

describe('withAndroidManifestCleanup', () => {
  test('adds density and fontScale to MainActivity configChanges', async () => {
    const result = await applyManifestCleanup(createManifest(TEMPLATE_CONFIG_CHANGES))

    expect(configChangesOf(result)).toBe(`${TEMPLATE_CONFIG_CHANGES}|density|fontScale`)
  })

  test('keeps existing configChanges entries and is idempotent', async () => {
    const once = await applyManifestCleanup(createManifest(TEMPLATE_CONFIG_CHANGES))
    const twice = await applyManifestCleanup(once)

    expect(configChangesOf(once)).toBe(`${TEMPLATE_CONFIG_CHANGES}|density|fontScale`)
    expect(configChangesOf(twice)).toBe(`${TEMPLATE_CONFIG_CHANGES}|density|fontScale`)
  })

  test('adds only the missing entries when one is already listed', async () => {
    const result = await applyManifestCleanup(createManifest(`${TEMPLATE_CONFIG_CHANGES}|density`))

    expect(configChangesOf(result)).toBe(`${TEMPLATE_CONFIG_CHANGES}|density|fontScale`)
  })
})
