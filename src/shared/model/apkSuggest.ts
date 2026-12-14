import AsyncStorage from '@react-native-async-storage/async-storage'
import { action } from '@reatom/framework'

/** Setting key: the visitor asked not to see the APK install suggestion again. */
export const APK_SUGGEST_DISMISSED_KEY = 'apk_suggest_dismissed'

/**
 * Reads the persisted dismissal. `undefined` means the visitor never answered —
 * the suggestion has to be shown. A storage failure fails open the same way:
 * hiding the offer on a broken read would silently drop a legitimate prompt.
 */
export const readApkSuggestDismissed = async (): Promise<boolean | undefined> => {
  try {
    const stored = await AsyncStorage.getItem(APK_SUGGEST_DISMISSED_KEY)
    if (stored === null) return undefined

    return stored === 'true'
  } catch (error) {
    console.error('Failed to read the APK suggestion dismissal:', error)

    return undefined
  }
}

export const setApkSuggestDismissed = action(async (_ctx, dismissed: boolean) => {
  await AsyncStorage.setItem(APK_SUGGEST_DISMISSED_KEY, String(dismissed))

  return dismissed
}, 'setApkSuggestDismissed')
