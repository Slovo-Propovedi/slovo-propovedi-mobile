import { Stack } from 'expo-router'
import { useMemo } from 'react'
import { type ColorValue } from 'react-native'
import { HeaderBackButton } from 'widgets/sub-screen-header-back'
import { useTheme } from 'shared/ui/theme'

const TOOLS_FALLBACK_ROUTE = '/admin'

const renderToolsBack = (props: { tintColor?: ColorValue }) => (
  <HeaderBackButton tintColor={props.tintColor} fallbackRoute={TOOLS_FALLBACK_ROUTE} />
)

/**
 * Tools route in the `/admin` stack. Header setup lives here so
 * `app/admin/_layout.tsx` stays a thin wrapper.
 */
export const useToolsScreens = () => {
  const { currentTheme } = useTheme()

  return useMemo(
    () => (
      <Stack.Screen
        name='tools'
        options={{
          headerLeft: renderToolsBack,
          headerShown: true,
          headerStyle: { backgroundColor: currentTheme.background },
          headerTintColor: currentTheme.text,
          headerTitleStyle: { color: currentTheme.text },
          title: 'Инструменты',
        }}
      />
    ),
    [currentTheme],
  )
}
