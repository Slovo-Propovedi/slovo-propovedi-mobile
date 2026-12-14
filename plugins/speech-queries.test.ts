import { type AndroidManifest, type ExportedConfig } from '@expo/config-plugins'
import { withSpeechQueries } from './speech-queries'

const RECOGNIZE_SPEECH_ACTION = 'android.speech.action.RECOGNIZE_SPEECH'
const VIEW_ACTION = 'android.intent.action.VIEW'
const BROWSABLE_CATEGORY = 'android.intent.category.BROWSABLE'

const createManifest = (queries: AndroidManifest['manifest']['queries']): AndroidManifest => ({
  manifest: {
    $: { package: 'ru.test', 'xmlns:android': 'http://schemas.android.com/apk/res/android' },
    queries,
  },
})

const applySpeechQueries = async (manifest: AndroidManifest): Promise<AndroidManifest> => {
  const baseConfig = { name: 'test', slug: 'test' }
  // ConfigPlugin is typed ExpoConfig → ExpoConfig; the mods it registers live on ExportedConfig.
  const configWithMods = withSpeechQueries(baseConfig) as ExportedConfig
  const manifestMod = configWithMods.mods?.android?.manifest

  if (!manifestMod) throw new Error('withSpeechQueries did not register an android manifest mod')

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

const queryActions = (manifest: AndroidManifest): string[] =>
  manifest.manifest.queries.flatMap(query =>
    (query.intent ?? []).flatMap(intent =>
      (intent.action ?? []).map(action => action.$['android:name']),
    ),
  )

const countSpeechQueries = (manifest: AndroidManifest): number =>
  queryActions(manifest).filter(action => action === RECOGNIZE_SPEECH_ACTION).length

describe('withSpeechQueries', () => {
  test('adds the recognizer action into the existing <queries> block', async () => {
    const result = await applySpeechQueries(
      createManifest([
        {
          intent: [
            {
              action: [{ $: { 'android:name': VIEW_ACTION } }],
              category: [{ $: { 'android:name': BROWSABLE_CATEGORY } }],
            },
          ],
        },
      ]),
    )

    expect(result.manifest.queries).toHaveLength(1)
    expect(queryActions(result)).toEqual([VIEW_ACTION, RECOGNIZE_SPEECH_ACTION])
  })

  test('creates the <queries> block when the manifest has none', async () => {
    const result = await applySpeechQueries(createManifest([]))

    expect(result.manifest.queries).toHaveLength(1)
    expect(countSpeechQueries(result)).toBe(1)
  })

  test('is idempotent when prebuild runs again on its own output', async () => {
    const once = await applySpeechQueries(createManifest([]))
    const twice = await applySpeechQueries(once)

    expect(twice.manifest.queries).toHaveLength(1)
    expect(countSpeechQueries(twice)).toBe(1)
  })
})
