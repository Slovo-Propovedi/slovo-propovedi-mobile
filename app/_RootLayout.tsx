import { useAction } from '@reatom/npm-react'
import { Stack } from 'expo-router'
import { useEffect, useMemo } from 'react'
import { type ColorValue, View } from 'react-native'
import { SettingsHeaderMenu } from 'pages/settings'
import { useHardwareBackCascade, useLaunchBarState } from 'widgets/expandable-player'
import { RootOverlays } from 'widgets/root-overlays'
import { HeaderBackButton } from 'widgets/sub-screen-header-back'
import { useOtaAutoApply, useOtaForegroundCheck } from 'features/app-update'
import { useOfflineRegistrySync } from 'features/offline-sermons'
import {
  HelpHeaderButton,
  OnboardingHelpRow,
  OnboardingTarget,
  useAutoTours,
} from 'features/onboarding'
import { useUpdateNotificationResponse } from 'features/update-notification'
import { useFeatureFlagsRefetchOnForeground } from 'entities/feature-flags'
import { useForegroundPlaybackReconcile, usePlaybackProgressSaver } from 'entities/player'
import { useFocusModalityRoot, useKeyboardFocusTracking } from 'shared/lib/focus-visibility'
import { useRegionEntryRouteReset } from 'shared/lib/list-navigation'
import { subscribeToNetwork } from 'shared/lib/network'
import { setWebTabCycleWideLayout, useWebTabCycleRoot } from 'shared/lib/tab-cycle'
import { checkForUpdateAction } from 'shared/model'
import { SUB_SCREENS, useColdStartLinkRecovery } from 'shared/routing'
import { useIsWideLayout } from 'shared/ui/layout'
import { useSplashBackdropColor } from 'shared/ui/splash-screen'
import { useTheme } from 'shared/ui/theme'
// Module-level: subscribes once for the app lifetime
subscribeToNetwork()

// Stable renderers: expo-router passes `options` into `navigation.setOptions`
// on every change (see expo-router Screen.js). A fresh inline function each
// render makes those options "change" → setState → re-render → setState loop
// ("Maximum update depth exceeded"). Module-level refs stay identical.
const HEADER_BACK_TARGET_ID = 'header.back'

const renderHeaderBack = (props: { tintColor?: ColorValue }) => (
  <OnboardingTarget id={HEADER_BACK_TARGET_ID}>
    <HeaderBackButton tintColor={props.tintColor} />
  </OnboardingTarget>
)

const renderHelp = (props: { tintColor?: ColorValue }) => (
  <HelpHeaderButton tintColor={props.tintColor} />
)

const renderSettingsHelpRow = (props: { tintColor?: ColorValue }) => (
  <OnboardingHelpRow tintColor={props.tintColor}>
    <SettingsHeaderMenu tintColor={props.tintColor} />
  </OnboardingHelpRow>
)

const RootLayout = () => {
  const { currentTheme } = useTheme()
  const rootBackgroundColor = useSplashBackdropColor(currentTheme.background)
  const checkForUpdate = useAction(checkForUpdateAction)
  useUpdateNotificationResponse()
  usePlaybackProgressSaver()
  useForegroundPlaybackReconcile()
  useOtaAutoApply()
  useOtaForegroundCheck()
  useFeatureFlagsRefetchOnForeground()
  useOfflineRegistrySync()
  useColdStartLinkRecovery()
  useKeyboardFocusTracking()
  useHardwareBackCascade()
  useLaunchBarState()
  useAutoTours()
  const focusModalityRootProps = useFocusModalityRoot()
  const webTabCycleRootProps = useWebTabCycleRoot()
  const isWideLayout = useIsWideLayout()
  useRegionEntryRouteReset()

  useEffect(() => {
    setWebTabCycleWideLayout(isWideLayout)
  }, [isWideLayout])

  useEffect(() => {
    const timer = setTimeout(() => void checkForUpdate(), 0)
    return () => clearTimeout(timer)
  }, [checkForUpdate])

  const subScreens = useMemo(
    () =>
      SUB_SCREENS.map(({ name, title }) => (
        <Stack.Screen
          key={name}
          name={name}
          options={{
            headerLeft: renderHeaderBack,
            headerRight: name === 'settings' ? renderSettingsHelpRow : renderHelp,
            headerStyle: { backgroundColor: currentTheme.background },
            headerTintColor: currentTheme.text,
            headerTitleStyle: { color: currentTheme.text },
            title,
          }}
        />
      )),
    [currentTheme],
  )

  return (
    <View
      style={{ backgroundColor: rootBackgroundColor, flex: 1 }}
      {...focusModalityRootProps}
      {...webTabCycleRootProps}
    >
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: currentTheme.background },
          headerTitleAlign: 'center',
        }}
      >
        <Stack.Screen name='index' options={{ headerShown: false }} />
        <Stack.Screen name='(tabs)' options={{ headerShown: false }} />
        <Stack.Screen name='admin' options={{ headerShown: false }} />
        <Stack.Screen name='+not-found' options={{ headerShown: false }} />
        {subScreens}
      </Stack>
      <RootOverlays />
    </View>
  )
}

export default RootLayout
