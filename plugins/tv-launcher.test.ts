import { type AndroidManifest, type ExportedConfig } from '@expo/config-plugins'
import { withTvLauncher } from './tv-launcher'

const MAIN_ACTIVITY_NAME = '.MainActivity'
const LAUNCHER_CATEGORY = 'android.intent.category.LAUNCHER'
const LEANBACK_CATEGORY = 'android.intent.category.LEANBACK_LAUNCHER'
const MAIN_ACTION = 'android.intent.action.MAIN'
const VIEW_ACTION = 'android.intent.action.VIEW'
const LEANBACK_FEATURE = 'android.software.leanback'
const TOUCHSCREEN_FEATURE = 'android.hardware.touchscreen'

// Mirrors the prebuilt app/src/main/AndroidManifest.xml: launcher filter plus the expo-router
// deep-link filter and NO uses-feature declarations (the template has none). The orientation
// attribute must pass through untouched.
const createPrebuiltManifest = (): AndroidManifest =>
  ({
    manifest: {
      $: { package: 'ru.test', 'xmlns:android': 'http://schemas.android.com/apk/res/android' },
      application: [
        {
          $: { 'android:name': '.MainApplication' },
          activity: [
            {
              $: {
                'android:exported': 'true',
                'android:name': MAIN_ACTIVITY_NAME,
                'android:screenOrientation': 'portrait',
              },
              'intent-filter': [
                {
                  action: [{ $: { 'android:name': MAIN_ACTION } }],
                  category: [{ $: { 'android:name': LAUNCHER_CATEGORY } }],
                },
                {
                  action: [{ $: { 'android:name': VIEW_ACTION } }],
                  category: [{ $: { 'android:name': 'android.intent.category.BROWSABLE' } }],
                  data: [{ $: { 'android:scheme': 'ru.test' } }],
                },
              ],
            },
          ],
        },
      ],
      queries: [],
    },
  }) as AndroidManifest

const applyTvLauncher = async (manifest: AndroidManifest): Promise<AndroidManifest> => {
  const baseConfig = { name: 'test', slug: 'test' }
  // ConfigPlugin is typed ExpoConfig → ExpoConfig; the mods it registers live on ExportedConfig.
  const configWithMods = withTvLauncher(baseConfig) as ExportedConfig
  const manifestMod = configWithMods.mods?.android?.manifest

  if (!manifestMod) throw new Error('withTvLauncher did not register an android manifest mod')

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

const categoriesOf = (manifest: AndroidManifest): string[] =>
  mainActivity(manifest)?.['intent-filter']?.flatMap(
    filter => filter.category?.map(category => category.$['android:name']) ?? [],
  ) ?? []

const countCategory = (manifest: AndroidManifest, name: string): number =>
  categoriesOf(manifest).filter(category => category === name).length

const featuresOf = (manifest: AndroidManifest) => manifest.manifest['uses-feature'] ?? []

const findFeatures = (manifest: AndroidManifest, name: string) =>
  featuresOf(manifest).filter(feature => feature.$['android:name'] === name)

describe('withTvLauncher', () => {
  test('adds the leanback launcher category exactly once and keeps LAUNCHER', async () => {
    const result = await applyTvLauncher(createPrebuiltManifest())

    expect(countCategory(result, LEANBACK_CATEGORY)).toBe(1)
    expect(countCategory(result, LAUNCHER_CATEGORY)).toBe(1)
  })

  test('declares the leanback and touchscreen features as optional exactly once', async () => {
    const result = await applyTvLauncher(createPrebuiltManifest())
    const leanback = findFeatures(result, LEANBACK_FEATURE)
    const touchscreen = findFeatures(result, TOUCHSCREEN_FEATURE)

    expect(leanback).toHaveLength(1)
    expect(leanback[0].$['android:required']).toBe('false')
    expect(touchscreen).toHaveLength(1)
    expect(touchscreen[0].$['android:required']).toBe('false')
  })

  test('passes the screenOrientation attribute through untouched', async () => {
    const result = await applyTvLauncher(createPrebuiltManifest())

    expect(mainActivity(result)?.$['android:screenOrientation']).toBe('portrait')
  })

  test('keeps the deep-link intent filter untouched', async () => {
    const result = await applyTvLauncher(createPrebuiltManifest())
    const deepLinkFilter = mainActivity(result)?.['intent-filter']?.[1]

    expect(deepLinkFilter?.action).toEqual([{ $: { 'android:name': VIEW_ACTION } }])
    expect(deepLinkFilter?.data).toEqual([{ $: { 'android:scheme': 'ru.test' } }])
  })

  test('is idempotent when prebuild runs again on its own output', async () => {
    const once = await applyTvLauncher(createPrebuiltManifest())
    const twice = await applyTvLauncher(once)

    expect(countCategory(twice, LEANBACK_CATEGORY)).toBe(1)
    expect(findFeatures(twice, LEANBACK_FEATURE)).toHaveLength(1)
    expect(findFeatures(twice, TOUCHSCREEN_FEATURE)).toHaveLength(1)
    expect(featuresOf(twice)).toHaveLength(2)
  })
})
