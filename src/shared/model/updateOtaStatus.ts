import { APP_VERSION } from '../config/version'
import { loadExpoUpdates } from './loadExpoUpdates'
import { getRunningManifestVersion, resolveEffectiveAppVersion } from './updateOtaGate'

// expo-updates is native-only, so it is imported lazily through
// loadExpoUpdates: web builds must never evaluate it (see the Platform.OS guard
// in checkForUpdateAction — the PWA updates itself through the service worker).
// A failed import (Expo Go, web bundle) falls back to the baked version, i.e.
// the pre-OTA behavior.
export const readRunningAppVersion = async (): Promise<string> => {
  try {
    const { isEmbeddedLaunch, manifest } = await loadExpoUpdates()

    return resolveEffectiveAppVersion({
      appVersion: APP_VERSION,
      isEmbeddedLaunch,
      manifestVersion: getRunningManifestVersion(manifest),
    })
  } catch (error) {
    console.warn('[update] expo-updates unavailable, using APP_VERSION:', error)
    return APP_VERSION
  }
}

let inFlightCheck: null | Promise<boolean | null> = null
let inFlightDownload: null | Promise<boolean> = null

// null marks a failed manifest request, distinct from "no bundle available".
const requestOtaAvailability = async (): Promise<boolean | null> => {
  try {
    const { checkForUpdateAsync } = await loadExpoUpdates()
    const { isAvailable } = await checkForUpdateAsync()
    console.warn(`[ota] check ${isAvailable ? 'available' : 'none'}`)

    return isAvailable
  } catch (error) {
    console.warn('[ota] check failed:', error)
    return null
  }
}

// One manifest check at a time: the APK-dialog gate and the foreground resume
// check share an in-flight request instead of double-fetching the manifest.
const checkOtaAvailability = (): Promise<boolean | null> => {
  if (!inFlightCheck)
    inFlightCheck = requestOtaAvailability().finally(() => {
      inFlightCheck = null
    })

  return inFlightCheck
}

// Whether the OTA server already has a bundle for THIS build's runtimeVersion.
// Asked only on the rare newer-release path: checkForUpdateAsync performs its own
// manifest request (the same one expo-updates already runs on launch). Any
// failure counts as "no OTA" — the APK dialog is the safe fallback.
export const isOtaUpdateAvailable = async (): Promise<boolean> =>
  (await checkOtaAvailability()) === true

const requestOtaDownload = async (): Promise<boolean> => {
  try {
    const { fetchUpdateAsync } = await loadExpoUpdates()
    await fetchUpdateAsync()
    console.warn('[ota] download ok')
    return true
  } catch (error) {
    console.warn('[ota] download failed:', error)
    return false
  }
}

// One download at a time: overlapping resume/periodic triggers await the same
// fetch instead of asking the native module to download the bundle twice.
const downloadOtaUpdate = (): Promise<boolean> => {
  if (!inFlightDownload)
    inFlightDownload = requestOtaDownload().finally(() => {
      inFlightDownload = null
    })

  return inFlightDownload
}

// Foreground path: reuse the shared manifest check and, when a bundle exists,
// download it for useOtaAutoApply to apply once the player is idle. Failures are
// swallowed (offline, Expo Go) — they must never disrupt the running app. The
// boolean result lets the caller retry on the next warm resume after a failed
// background attempt.
export const checkAndDownloadOtaUpdate = async (): Promise<boolean> => {
  const availability = await checkOtaAvailability()
  if (availability === null) return false
  if (!availability) return true
  return downloadOtaUpdate()
}
