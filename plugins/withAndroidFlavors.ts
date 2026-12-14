import { type ConfigPlugin, withAppBuildGradle, withDangerousMod } from '@expo/config-plugins'
import { ENV } from '../src/shared/config/env.ts'
import { writeFlavorSourceSets } from './flavorSourceSets.ts'
import {
  ANDROID_RESOURCES_BLOCK,
  APP_FLAVORS_BLOCK,
  APP_LINT_BLOCK,
  DEBUGGABLE_VARIANTS_ACTIVE,
  DEBUGGABLE_VARIANTS_COMMENTED,
  LEGACY_PACKAGING_ANCHOR,
  PACKAGING_OPTIONS_ANCHOR,
  WORKLETS_PICK_FIRSTS_BLOCK,
} from './gradleSnippets.ts'

const UNCOMMENTED_DEBUGGABLE_VARIANTS = /^\s*debuggableVariants\s*=\s*\[/m

// Verbatim markers unique to this plugin's injected output. The guards must
// detect our own previously-injected blocks, not generic Gradle vocabulary that
// a future Expo template could legitimately contain.
const APP_FLAVORS_MARKER = 'applicationIdSuffix ".dev"'
const APP_LINT_MARKER = 'checkReleaseBuilds = false'
const WORKLETS_PICK_FIRSTS_MARKER = 'lib/arm64-v8a/libworklets.so'

const insertBefore = (contents: string, anchor: string, block: string): string => {
  if (!contents.includes(anchor))
    throw new Error(`withAndroidFlavors: anchor not found in generated Gradle file: ${anchor}`)

  return contents.replace(anchor, `${block}${anchor}`)
}

const insertAfter = (contents: string, anchor: string, block: string): string => {
  if (!contents.includes(anchor))
    throw new Error(`withAndroidFlavors: anchor not found in generated Gradle file: ${anchor}`)

  return contents.replace(anchor, `${anchor}\n${block}`)
}

const applyDebuggableVariants = (contents: string): string => {
  if (UNCOMMENTED_DEBUGGABLE_VARIANTS.test(contents)) return contents
  if (!contents.includes(DEBUGGABLE_VARIANTS_COMMENTED))
    throw new Error(
      'withAndroidFlavors: debuggableVariants template line not found in android/app/build.gradle',
    )

  return contents.replace(DEBUGGABLE_VARIANTS_COMMENTED, DEBUGGABLE_VARIANTS_ACTIVE)
}

const applyAppFlavors = (contents: string): string => {
  const withFlavors = contents.includes(APP_FLAVORS_MARKER)
    ? contents
    : insertBefore(contents, PACKAGING_OPTIONS_ANCHOR, APP_FLAVORS_BLOCK)

  return withFlavors.includes(APP_LINT_MARKER)
    ? withFlavors
    : insertAfter(withFlavors, ANDROID_RESOURCES_BLOCK, APP_LINT_BLOCK)
}

const applyWorkletsPickFirsts = (contents: string): string => {
  if (contents.includes(WORKLETS_PICK_FIRSTS_MARKER)) return contents
  return insertAfter(contents, LEGACY_PACKAGING_ANCHOR, WORKLETS_PICK_FIRSTS_BLOCK)
}

const withFlavoredAppBuildGradle: ConfigPlugin = config =>
  withAppBuildGradle(config, gradleConfig => {
    gradleConfig.modResults.contents = [
      applyDebuggableVariants,
      applyAppFlavors,
      applyWorkletsPickFirsts,
    ].reduce((contents, apply) => apply(contents), gradleConfig.modResults.contents)

    return gradleConfig
  })

// Per-flavor source sets: launcher labels and the VIEW-scheme split.
const withFlavorSourceSets: ConfigPlugin = config =>
  withDangerousMod(config, [
    'android',
    dangerousConfig => {
      writeFlavorSourceSets(dangerousConfig.modRequest.platformProjectRoot, ENV.webHostname)

      return dangerousConfig
    },
  ])

// Adds the dev/prod/tv product flavors, per-flavor application names, per-flavor
// custom URL schemes and the worklets pickFirsts that local + CI Android builds
// rely on. Runs during `expo prebuild` so a wiped android/ directory is restored
// automatically. `tv` is a separate app (applicationId `ru.slovopropovedi.tv`)
// with the label «Слово.Проповеди ТВ», so a TV install coexists with the phone
// build on the same device.
export const withAndroidFlavors: ConfigPlugin = config =>
  withFlavorSourceSets(withFlavoredAppBuildGradle(config))
