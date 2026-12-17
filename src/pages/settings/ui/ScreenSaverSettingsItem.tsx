import { Linking } from 'react-native'
import { isTVPlatform } from 'shared/lib/tv'
import { SettingsItem } from './SettingsItem'

const DREAM_SETTINGS_ACTION = 'android.settings.DREAM_SETTINGS'

// TV-only entry to Android's system screen saver picker. The app's own DreamService
// (plugins/withTvDreamService.ts) can be selected there once; hidden on phones/web.
export const ScreenSaverSettingsItem = ({
  onboardingTargetId,
}: {
  onboardingTargetId?: string
}) => {
  if (!isTVPlatform()) return null

  const handlePress = () => {
    Linking.sendIntent(DREAM_SETTINGS_ACTION).catch((error: unknown) => {
      console.error('[ScreenSaverSettingsItem] Failed to open dream settings:', error)
    })
  }

  return (
    <SettingsItem
      icon='tv-outline'
      onPress={handlePress}
      title='Заставка экрана'
      onboardingTargetId={onboardingTargetId}
      description='Показывать сплэш приложения во время простоя'
    />
  )
}
