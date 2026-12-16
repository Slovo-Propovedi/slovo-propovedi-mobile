import { type AndroidManifest, type ExportedConfig } from '@expo/config-plugins'
import { withAndroidManifestCleanup } from './withAndroidManifestCleanup'

const MAIN_ACTIVITY_NAME = '.MainActivity'
const CONFIG_CHANGES_ATTRIBUTE = 'android:configChanges'
const SCREEN_ORIENTATION_ATTRIBUTE = 'android:screenOrientation'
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
        'meta-data': [
          {
            $: {
              'android:name': 'com.google.firebase.messaging.default_notification_channel_id',
              'android:value': 'default',
            },
          },
          {
            $: {
              'android:name': 'com.google.firebase.messaging.default_notification_icon',
              'android:resource': '@drawable/notification_icon',
            },
          },
          {
            $: {
              'android:name': 'expo.modules.updates.EXPO_UPDATE_URL',
              'android:value': 'https://updates.example.test',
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

const metaDataNames = (manifest: AndroidManifest): string[] =>
  (manifest.manifest.application?.[0]['meta-data'] ?? []).map(entry => entry.$['android:name'])

describe('withAndroidManifestCleanup', () => {
  test('strips the portrait screenOrientation from MainActivity', async () => {
    const result = await applyManifestCleanup(createManifest(TEMPLATE_CONFIG_CHANGES))

    expect(mainActivity(result)?.$[SCREEN_ORIENTATION_ATTRIBUTE]).toBeUndefined()
  })

  test('removes FCM meta-data and keeps expo.modules.* meta-data', async () => {
    const result = await applyManifestCleanup(createManifest(TEMPLATE_CONFIG_CHANGES))

    expect(metaDataNames(result)).toEqual(['expo.modules.updates.EXPO_UPDATE_URL'])
  })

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
