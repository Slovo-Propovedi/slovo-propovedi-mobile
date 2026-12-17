import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { type ConfigPlugin, withAndroidManifest, withDangerousMod } from '@expo/config-plugins'
import { writeTvDreamFiles } from './tvDreamServiceFiles.ts'
import { applyTvDreamManifest } from './tvDreamServiceManifest.ts'

const NAMESPACE_PATTERN = /^\s*namespace\s+['"]([^'"]+)['"]/m
const PACKAGE_PATTERN = /^\s*package\s+([\w.]+)/m
const MISSING_NAMESPACE_ERROR =
  'withTvDreamService: namespace not found in MainActivity.kt or app/build.gradle'

const readGradleNamespace = (platformProjectRoot: string): null | string => {
  const gradlePath = join(platformProjectRoot, 'app', 'build.gradle')

  if (!existsSync(gradlePath)) return null

  return NAMESPACE_PATTERN.exec(readFileSync(gradlePath, 'utf8'))?.[1] ?? null
}

const findMainActivity = (directory: string): null | string => {
  if (!existsSync(directory)) return null

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const fullPath = join(directory, entry.name)

    if (entry.isDirectory()) {
      const nested = findMainActivity(fullPath)
      if (nested) return nested
    } else if (entry.name === 'MainActivity.kt') return fullPath
  }

  return null
}

const readMainActivityNamespace = (platformProjectRoot: string): null | string => {
  const mainActivityPath = findMainActivity(join(platformProjectRoot, 'app', 'src', 'main', 'java'))

  if (!mainActivityPath) return null

  return PACKAGE_PATTERN.exec(readFileSync(mainActivityPath, 'utf8'))?.[1] ?? null
}

// Resolved from the generated project instead of hardcoding: the generated
// MainActivity.kt package is authoritative because prebuild's package-refactor and
// appBuildGradle mods rewrite the template package/namespace after manifest mods run
// (the initial template namespace is the template placeholder). app/build.gradle is
// the fallback when MainActivity.kt is absent.
const resolveNamespace = (platformProjectRoot: string): string => {
  const namespace =
    readMainActivityNamespace(platformProjectRoot) ?? readGradleNamespace(platformProjectRoot)

  if (!namespace) throw new Error(MISSING_NAMESPACE_ERROR)

  return namespace
}

// Registers a DreamService so Android TV's system screensaver shows the app splash.
// Idempotent: the manifest service entry is replaced and generated files are rewritten
// only when their content differs. Requires expo-splash-screen's generated resources
// (splashscreen_logo drawable, splashscreen_background color in values/values-night).
export const withTvDreamService: ConfigPlugin = config => {
  const withManifest = withAndroidManifest(config, manifestConfig => {
    const namespace = resolveNamespace(manifestConfig.modRequest.platformProjectRoot)

    manifestConfig.modResults.manifest = applyTvDreamManifest(
      manifestConfig.modResults.manifest,
      namespace,
    )

    return manifestConfig
  })

  return withDangerousMod(withManifest, [
    'android',
    dangerousConfig => {
      const { platformProjectRoot } = dangerousConfig.modRequest

      writeTvDreamFiles(platformProjectRoot, resolveNamespace(platformProjectRoot))

      return dangerousConfig
    },
  ])
}
