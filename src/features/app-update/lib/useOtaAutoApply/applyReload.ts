import { Asset } from 'expo-asset'
import { reloadAsync } from 'expo-updates'
import darkSplashIcon from '../../../../../assets/dark-splash-icon.png'
import lightSplashIcon from '../../../../../assets/light-splash-icon.png'

// Native splash parity: expo-splash-screen draws the icon at 152dp (app.config.ts
// `splashImageProps.imageWidth`). expo-updates only auto-fills dimensions for a numeric
// `require()` source; a plain URI string leaves them undefined and the native view falls
// back to MATCH_PARENT, painting the icon screen-wide. State the size explicitly.
const OTA_RELOAD_ICON_SIZE_DP = 152

const lightSplashIconAsset = Asset.fromModule(lightSplashIcon)
const darkSplashIconAsset = Asset.fromModule(darkSplashIcon)

// The native reload screen reads only a real local file (BitmapFactory.decodeFile):
// a bundler/http URI or an APK resource cannot be painted. Anything but `localUri`
// is dropped so the screen degrades to the themed background and spinner.
const resolveReloadScreenImage = async (asset: Asset): Promise<string | undefined> => {
  try {
    await asset.downloadAsync()
    return asset.localUri ?? undefined
  } catch (error) {
    console.warn('[update] ota reload screen image unavailable:', error)
    return undefined
  }
}

// A URI string carries no dimensions, so wrap it into the object source expo-updates
// forwards as-is to the native reload screen (there width/height are applied in dp).
const sizeReloadScreenImage = (uri: string | undefined) =>
  uri ? { height: OTA_RELOAD_ICON_SIZE_DP, url: uri, width: OTA_RELOAD_ICON_SIZE_DP } : undefined

export const applyReload = async (backgroundColor: string, isLight: boolean): Promise<void> => {
  // Pre-cache both contour-mark images once, so a later theme flip applies
  // without a re-download; each apply uses exactly one.
  const [lightSplashIconUri, darkSplashIconUri] = await Promise.all([
    resolveReloadScreenImage(lightSplashIconAsset),
    resolveReloadScreenImage(darkSplashIconAsset),
  ])
  const image = sizeReloadScreenImage(isLight ? lightSplashIconUri : darkSplashIconUri)

  await reloadAsync({
    reloadScreenOptions: {
      backgroundColor,
      fade: true,
      image,
      imageResizeMode: 'contain',
      spinner: { enabled: false },
    },
  }).catch((error: unknown) => {
    console.warn('[update] ota auto-apply reload failed:', error)
  })
}
