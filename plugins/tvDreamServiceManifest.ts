import { type AndroidManifest } from '@expo/config-plugins'

const SERVICE_CLASS_NAME = 'SplashDreamService'
const DREAM_ACTION = 'android.service.dreams.DreamService'
const DEFAULT_CATEGORY = 'android.intent.category.DEFAULT'
const DREAM_META_DATA = 'android.service.dream'
const DREAM_INFO_REF = '@xml/dream_info'
const MISSING_APPLICATION_ERROR =
  'withTvDreamService: <application> not found in AndroidManifest.xml'

type Application = NonNullable<ManifestTag['application']>[number]
type DreamServiceEntry = {
  'meta-data': { $: { 'android:name': string; 'android:resource': string } }[]
} & NonNullable<Application['service']>[number]
type ManifestTag = AndroidManifest['manifest']

const buildDreamService = (className: string): DreamServiceEntry => ({
  $: { 'android:exported': 'true', 'android:name': className },
  'intent-filter': [
    {
      action: [{ $: { 'android:name': DREAM_ACTION } }],
      category: [{ $: { 'android:name': DEFAULT_CATEGORY } }],
    },
  ],
  'meta-data': [{ $: { 'android:name': DREAM_META_DATA, 'android:resource': DREAM_INFO_REF } }],
})

// Adds (or replaces) the DreamService entry. The full class name uses the code namespace,
// not the applicationId — the TV flavor is a separate applicationId with the same package.
export const applyTvDreamManifest = (manifest: ManifestTag, namespace: string): ManifestTag => {
  const application = manifest.application?.[0]

  if (!application) throw new Error(MISSING_APPLICATION_ERROR)

  const className = `${namespace}.${SERVICE_CLASS_NAME}`
  const otherServices = (application.service ?? []).filter(
    service => service.$['android:name'] !== className,
  )

  application.service = [...otherServices, buildDreamService(className)]

  return manifest
}
