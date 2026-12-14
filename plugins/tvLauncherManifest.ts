import { type AndroidManifest } from '@expo/config-plugins'

// Leanback manifest rewrite: the launch activity gains the LEANBACK_LAUNCHER category (TV homes
// only list apps that also declare it), both TV features are declared optional so the same APK
// still installs on touch-only phones, and the launchable entry gets a banner. The transform is
// pure and idempotent: applying it to its own output changes nothing.
//
// The leanback home row draws the launch activity's `android:banner`; an activity without its
// own banner inherits the <application> one, so the banner is declared once at application
// level (320x180dp = 640x360px, shipped in drawable-xhdpi). The launcher prints the app name
// under the tile itself, so the artwork carries the brand mark alone.
const LAUNCHER_CATEGORY = 'android.intent.category.LAUNCHER'
const LEANBACK_CATEGORY = 'android.intent.category.LEANBACK_LAUNCHER'
const MAIN_ACTIVITY_NAME_SUFFIX = '.MainActivity'
const BANNER_ATTRIBUTE = 'android:banner'
// Single source of truth for the drawable name: tv-launcher.ts writes the raster under it.
export const TV_BANNER_DRAWABLE = 'tv_banner'
const BANNER_DRAWABLE_REF = `@drawable/${TV_BANNER_DRAWABLE}`
const OPTIONAL_TV_FEATURES = [
  { name: 'android.software.leanback', required: 'false' },
  { name: 'android.hardware.touchscreen', required: 'false' },
] as const

const MISSING_APPLICATION_ERROR = 'withTvLauncher: <application> not found in AndroidManifest.xml'
const MISSING_ACTIVITY_ERROR = `withTvLauncher: ${MAIN_ACTIVITY_NAME_SUFFIX} activity not found`
const MISSING_LAUNCHER_ERROR = `withTvLauncher: launcher <intent-filter> not found on ${MAIN_ACTIVITY_NAME_SUFFIX}`

type ApplicationTag = NonNullable<ManifestTag['application']>[number]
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

const ensureLeanbackLauncher = (activity: NonNullable<ApplicationTag['activity']>[number]) => {
  const launcherFilter = activity['intent-filter']?.find(filter =>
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
}

const ensureBanner = (application: ApplicationTag) => {
  if (application.$[BANNER_ATTRIBUTE] === BANNER_DRAWABLE_REF) return

  application.$ = { ...application.$, [BANNER_ATTRIBUTE]: BANNER_DRAWABLE_REF }
}

export const applyTvLauncherManifest = (manifestTag: ManifestTag): ManifestTag => {
  const application = manifestTag.application?.[0]

  if (!application) throw new Error(MISSING_APPLICATION_ERROR)

  const mainActivity = application.activity?.find(activity =>
    activity.$['android:name'].endsWith(MAIN_ACTIVITY_NAME_SUFFIX),
  )

  if (!mainActivity) throw new Error(MISSING_ACTIVITY_ERROR)

  ensureLeanbackLauncher(mainActivity)
  ensureBanner(application)

  return ensureOptionalTvFeatures(manifestTag)
}
