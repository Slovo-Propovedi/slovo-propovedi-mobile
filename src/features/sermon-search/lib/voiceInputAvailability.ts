import { requireOptionalNativeModule } from 'expo'
import { Platform } from 'react-native'
import { isVoiceInputAvailable } from './webSpeechRecognition'

const ANDROID_RECOGNIZE_SPEECH = 'android.speech.action.RECOGNIZE_SPEECH'
const INTENT_LAUNCHER_MODULE = 'ExpoIntentLauncher'

type ActivityAvailabilityProbe = NonNullable<IntentLauncherAvailability['isActivityAvailable']>

interface IntentLauncherAvailability {
  isActivityAvailable?: (activityAction: string) => Promise<boolean>
}

// The probe lives in the patched ExpoIntentLauncher native module. Both the
// module and the function are absent when the JS bundle runs against a native
// build older than the probe (an OTA update over an old install).
const getActivityAvailabilityProbe = (): ActivityAvailabilityProbe | null => {
  const nativeModule =
    requireOptionalNativeModule<IntentLauncherAvailability>(INTENT_LAUNCHER_MODULE)

  return nativeModule?.isActivityAvailable ?? null
}

const probeAndroidVoiceInput = async (): Promise<boolean> => {
  const probe = getActivityAvailabilityProbe()

  // Legacy native build: keep the pre-probe behaviour (optimistic availability,
  // a genuine failure surfaces through the error dialog) so an OTA JS update
  // never mutes voice search on installs whose native side supports it.
  if (probe === null) return true

  try {
    return await probe(ANDROID_RECOGNIZE_SPEECH)
  } catch {
    // A failed probe is not proof of absence: stay on the legacy optimistic path.
    return true
  }
}

const resolveVoiceInputAvailability = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') return isVoiceInputAvailable()

  return probeAndroidVoiceInput()
}

let sessionAvailability: null | Promise<boolean> = null

/**
 * Resolves once per session whether voice input can run on this device.
 * Web checks the Web Speech constructor and iOS reports "no implementation"
 * (both through `isVoiceInputAvailable`); Android asks the patched
 * ExpoIntentLauncher module whether a default activity handles the recognizer
 * intent (`PackageManager.resolveActivity`), so a TV without a recognizer is
 * known before the first tap instead of failing inside the intent launch.
 * The in-flight promise is cached: every search field shares one probe.
 * @returns True when the mic may start a recognition session.
 */
export const checkVoiceInputAvailable = (): Promise<boolean> => {
  sessionAvailability ??= resolveVoiceInputAvailability()

  return sessionAvailability
}
