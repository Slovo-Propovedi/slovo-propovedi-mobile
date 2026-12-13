import { type AndroidManifest, type ConfigPlugin, withAndroidManifest } from '@expo/config-plugins'

// Single universal APK for phones and Android TV: phones keep
// android.intent.category.LAUNCHER, while TV launchers only list apps that also declare
// android.intent.category.LEANBACK_LAUNCHER. Both TV features are declared optional so the
// same APK still installs on touch-only phones. The rewrite is hand-written instead of using
// @react-native-tvos/config-tv to keep it local, explicit and limited to TV concerns. The mod
// is a pure manifest transformation: applying it to its own output changes nothing.
const LAUNCHER_CATEGORY = 'android.intent.category.LAUNCHER'
const LEANBACK_CATEGORY = 'android.intent.category.LEANBACK_LAUNCHER'
const MAIN_ACTIVITY_NAME_SUFFIX = '.MainActivity'
const OPTIONAL_TV_FEATURES = [
  { name: 'android.software.leanback', required: 'false' },
  { name: 'android.hardware.touchscreen', required: 'false' },
] as const

const MISSING_APPLICATION_ERROR = 'withTvLauncher: <application> not found in AndroidManifest.xml'
const MISSING_ACTIVITY_ERROR = `withTvLauncher: ${MAIN_ACTIVITY_NAME_SUFFIX} activity not found`
const MISSING_LAUNCHER_ERROR = `withTvLauncher: launcher <intent-filter> not found on ${MAIN_ACTIVITY_NAME_SUFFIX}`

type ManifestTag = AndroidManifest['manifest']
type UsesFeature = NonNullable<ManifestTag['uses-feature']>

// The written XML follows object key order, so <uses-feature> is rebuilt before <application>
// where the Android manifest schema expects it. Unknown elements are kept at the end.
const insertFeaturesBeforeApplication = (
  manifestTag: ManifestTag,
  features: UsesFeature,
): ManifestTag => {
  const {
    $,
    application,
    permission,
    queries,
    'uses-feature': _existingFeatures,
    'uses-permission': usesPermission,
    'uses-permission-sdk-23': usesPermissionSdk23,
    ...otherElements
  } = manifestTag

  return {
    $,
    ...(permission && { permission }),
    ...(usesPermission && { 'uses-permission': usesPermission }),
    ...(usesPermissionSdk23 && { 'uses-permission-sdk-23': usesPermissionSdk23 }),
    queries,
    'uses-feature': features,
    ...(application && { application }),
    ...otherElements,
  }
}

const ensureOptionalTvFeatures = (manifestTag: ManifestTag): ManifestTag => {
  const declaredFeatures = manifestTag['uses-feature'] ?? []
  const missingFeatures = OPTIONAL_TV_FEATURES.filter(feature =>
    declaredFeatures.every(entry => entry.$['android:name'] !== feature.name),
  )

  if (missingFeatures.length === 0) return manifestTag

  return insertFeaturesBeforeApplication(manifestTag, [
    ...declaredFeatures,
    ...missingFeatures.map(feature => ({
      $: { 'android:name': feature.name, 'android:required': feature.required },
    })),
  ])
}

export const withTvLauncher: ConfigPlugin = config =>
  withAndroidManifest(config, manifestConfig => {
    const application = manifestConfig.modResults.manifest.application?.[0]

    if (!application) throw new Error(MISSING_APPLICATION_ERROR)

    const mainActivity = application.activity?.find(activity =>
      activity.$['android:name'].endsWith(MAIN_ACTIVITY_NAME_SUFFIX),
    )

    if (!mainActivity) throw new Error(MISSING_ACTIVITY_ERROR)

    const launcherFilter = mainActivity['intent-filter']?.find(filter =>
      filter.category?.some(category => category.$['android:name'] === LAUNCHER_CATEGORY),
    )

    if (!launcherFilter) throw new Error(MISSING_LAUNCHER_ERROR)

    const hasLeanbackCategory =
      launcherFilter.category?.some(category => category.$['android:name'] === LEANBACK_CATEGORY) ??
      false

    if (!hasLeanbackCategory)
      launcherFilter.category = [
        ...(launcherFilter.category ?? []),
        { $: { 'android:name': LEANBACK_CATEGORY } },
      ]

    manifestConfig.modResults.manifest = ensureOptionalTvFeatures(
      manifestConfig.modResults.manifest,
    )

    return manifestConfig
  })
