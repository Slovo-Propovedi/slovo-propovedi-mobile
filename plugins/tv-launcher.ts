import { copyFile, mkdir, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { type ConfigPlugin, withAndroidManifest, withDangerousMod } from '@expo/config-plugins'
import { applyTvLauncherManifest, TV_BANNER_DRAWABLE } from './tvLauncherManifest.ts'

// Single universal APK for phones and Android TV. The manifest side (LEANBACK_LAUNCHER,
// optional TV features, the launcher banner attribute) lives in tvLauncherManifest.ts; this
// plugin also materialises the banner raster, because Expo config has no field for it.
// Hand-written instead of @react-native-tvos/config-tv to keep it local, explicit and limited
// to TV concerns.
const BANNER_ASSET_PATH = 'assets/tv-banner.png'
// The launcher requests the banner at 320x180dp; the committed asset is its xhdpi raster.
const BANNER_DRAWABLE_RELATIVE_PATH = `app/src/main/res/drawable-xhdpi/${TV_BANNER_DRAWABLE}.png`

const MISSING_BANNER_ASSET_ERROR = `withTvLauncher: ${BANNER_ASSET_PATH} not found`

const fileExists = async (path: string): Promise<boolean> => {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

const copyBannerDrawable = async (
  projectRoot: string,
  platformProjectRoot: string,
): Promise<void> => {
  const assetPath = join(projectRoot, BANNER_ASSET_PATH)

  // Fail fast: prebuild must not emit a banner attribute that points at a missing drawable.
  if (!(await fileExists(assetPath))) throw new Error(MISSING_BANNER_ASSET_ERROR)

  const drawablePath = join(platformProjectRoot, BANNER_DRAWABLE_RELATIVE_PATH)

  await mkdir(dirname(drawablePath), { recursive: true })
  await copyFile(assetPath, drawablePath)
}

export const withTvLauncher: ConfigPlugin = config => {
  const withManifest = withAndroidManifest(config, manifestConfig => {
    manifestConfig.modResults.manifest = applyTvLauncherManifest(manifestConfig.modResults.manifest)

    return manifestConfig
  })

  return withDangerousMod(withManifest, [
    'android',
    async prebuildConfig => {
      await copyBannerDrawable(
        prebuildConfig.modRequest.projectRoot,
        prebuildConfig.modRequest.platformProjectRoot,
      )

      return prebuildConfig
    },
  ])
}
