import { playlistEngine } from './PlaylistEngine'

const WARN_MESSAGE =
  '[player] disarmResume unavailable (old native binary?) — resume intent stays armed'

let warned = false

/**
 * Clears the native focus-resume intent on a manual pause/stop. A missing
 * native method (an old Android APK under an OTA JS bundle, or iOS where
 * disarmResume is not declared) must not throw or raise the error banner on
 * every pause: warn once per session and leave the intent armed.
 */
export const disarmResumeIntent = (): void => {
  try {
    playlistEngine.disarmResume()
  } catch (error) {
    if (warned) return
    warned = true
    console.warn(WARN_MESSAGE, error instanceof Error ? error.message : error)
  }
}
