import { type AndroidManifest, type ConfigPlugin, withAndroidManifest } from '@expo/config-plugins'

const RECOGNIZE_SPEECH_ACTION = 'android.speech.action.RECOGNIZE_SPEECH'

type ManifestQuery = AndroidManifest['manifest']['queries'][number]
type ManifestQueryIntent = NonNullable<ManifestQuery['intent']>[number]

const RECOGNIZE_SPEECH_INTENT: ManifestQueryIntent = {
  action: [{ $: { 'android:name': RECOGNIZE_SPEECH_ACTION } }],
}

const declaresRecognizeSpeech = (query: ManifestQuery): boolean =>
  query.intent?.some(intent =>
    intent.action?.some(action => action.$['android:name'] === RECOGNIZE_SPEECH_ACTION),
  ) ?? false

// `PackageManager.resolveActivity` only sees handlers the app is allowed to
// query: without this declaration Android 11+ package visibility hides the
// system recognizer, and the mic probe would wrongly report "unavailable" on
// phones. The intent is merged into the <queries> element expo already emits
// (deep-link VIEW/BROWSABLE) to keep a single block; a manifest without one
// gets a block of its own. Applying it twice changes nothing.
export const withSpeechQueries: ConfigPlugin = config =>
  withAndroidManifest(config, manifestConfig => {
    const { manifest } = manifestConfig.modResults

    if (manifest.queries?.some(declaresRecognizeSpeech)) return manifestConfig

    const [firstQuery, ...otherQueries] = manifest.queries ?? []
    manifest.queries = firstQuery
      ? [
          { ...firstQuery, intent: [...(firstQuery.intent ?? []), RECOGNIZE_SPEECH_INTENT] },
          ...otherQueries,
        ]
      : [{ intent: [RECOGNIZE_SPEECH_INTENT] }]

    return manifestConfig
  })
